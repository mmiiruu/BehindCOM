"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { MouseEvent, ReactNode } from "react";
import { MONTHS } from "@/form";
import { STATUS_LABELS } from "@/lib/admin/permissions";
import type { ApplicantRecord, ApplicationStatus } from "@/lib/admin/types";

const PATHS = {
  overview: "M3 16.5V9M8 16.5V3.5M13 16.5V11M18 16.5V6.5",
  people: "M7.5 9.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM2 16.5c.4-3 2.6-4.5 5.5-4.5s5.1 1.5 5.5 4.5M13.5 3.9a3 3 0 0 1 0 5.2M15.5 12.4c1.5.6 2.3 2 2.5 4.1",
  settings: "M2.5 6h8M15.5 6h2M2.5 14h2M9.5 14h8M13 8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM7 16.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
  key: "M7 13.5a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM11 9.5h7v3M15 9.5v2.5",
  trash: "M3.5 5.5h13M8 5.5v-2h4v2M5 5.5l.8 11h8.4l.8-11M8.5 8.5v5M11.5 8.5v5",
  site: "M3 9.5 10 3.5l7 6M5 8v8.5h10V8",
  out: "M8 3.5H4v13h4M8.5 10H17M14 7l3 3-3 3",
  back: "M12 4.5 6.5 10l5.5 5.5",
  next: "M8 4.5 13.5 10 8 15.5",
  refresh: "M16.5 10a6.5 6.5 0 1 1-2-4.7M16.5 2.5v3.5H13",
  search: "M9 14.5a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11ZM13 13l4 4",
};
export function Icon({ name }: { name: keyof typeof PATHS }) {
  return <svg className="adm-icon" viewBox="0 0 20 20" aria-hidden="true"><path d={PATHS[name]} /></svg>;
}

/** "2026-12-22 17:46:57" เป็น "22 ธ.ค. 17:46" ส่วนวันที่อย่างเดียวได้ "22 ธันวาคม 2569" */
const SHORT = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
export function when(at = "") {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?: (\d{2}:\d{2}))?/.exec(at);
  if (!m) return at;
  return m[4] ? `${Number(m[3])} ${SHORT[Number(m[2]) - 1]} ${m[4]}` : `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${Number(m[1]) + 543}`;
}
export const clock = (ms: number) => new Date(ms).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" });
export const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Bangkok" });

export const fullName = (a: ApplicantRecord) => [a.values.firstName, a.values.lastName].filter(Boolean).join(" ") || "ไม่ได้ระบุชื่อ";

export function Status({ status, rank }: { status: ApplicationStatus; rank?: number | null }) {
  return (
    <span className="adm-status">
      <i className={`adm-dot adm-dot--${status}`} aria-hidden="true" />
      {STATUS_LABELS[status]}
      {status === "waitlist" && rank ? ` ลำดับ ${rank}` : ""}
    </span>
  );
}

export function Head({ title, note, children }: { title: string; note?: ReactNode; children?: ReactNode }) {
  return (
    <div className="adm-head">
      <div>
        <h1>{title}</h1>
        {note && <p>{note}</p>}
      </div>
      {children && <div className="adm-head__side">{children}</div>}
    </div>
  );
}

/** บอกว่าข้อมูลที่เห็นเป็นของเมื่อไร และกดดึงใหม่ได้ */
export function Freshness({ at, busy, error, reload }: { at: number; busy: boolean; error?: string; reload: () => void }) {
  return (
    <div className="adm-fresh">
      <span role="status">{busy ? "กำลังอัปเดต" : error ? "อัปเดตไม่สำเร็จ" : at ? `อัปเดต ${clock(at)}` : ""}</span>
      <button className="adm-iconbtn" type="button" disabled={busy} onClick={reload} aria-label="ดึงข้อมูลล่าสุด" data-busy={busy || undefined}>
        <Icon name="refresh" />
      </button>
    </div>
  );
}

export function Skeleton({ rows = 6, label = "กำลังโหลดข้อมูลจาก Google Sheet" }: { rows?: number; label?: string }) {
  return (
    <div className="adm-skel" role="status">
      <p>{label}</p>
      {Array.from({ length: rows }, (_, i) => <div key={i} aria-hidden="true"><span /><span /><span /></div>)}
    </div>
  );
}

export function Problem({ message, retry }: { message: string; retry?: () => void }) {
  return (
    <div className="adm-state adm-state--error" role="alert">
      <p>{message}</p>
      {retry && <button className="btn btn--quiet btn--small" type="button" onClick={retry}>ลองใหม่</button>}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="adm-state">
      <h2>{title}</h2>
      {children}
    </div>
  );
}

export function ApplicantTable({ items, query = "" }: { items: ApplicantRecord[]; query?: string }) {
  const router = useRouter();
  // กดตรงไหนของแถวก็เปิดใบสมัคร ส่วนลิงก์ที่ชื่อใช้กับแป้นพิมพ์และการเปิดแท็บใหม่
  const open = (e: MouseEvent, href: string) => {
    if ((e.target as Element).closest("a") || getSelection()?.toString()) return;
    if (e.metaKey || e.ctrlKey) window.open(href, "_blank", "noopener");
    else router.push(href);
  };

  return (
    <div className="adm-table-wrap">
      <table className="adm-table adm-table--people">
        <thead>
          <tr><th>ผู้สมัคร</th><th>ชั้นและโรงเรียน</th><th>สถานะ</th><th className="adm-num">คะแนน</th><th>ส่งเมื่อ</th></tr>
        </thead>
        <tbody>
          {items.map((a) => (
            <tr key={a.id} onClick={(e) => open(e, `/admin/applicants/${a.id}${query}`)}>
              <td>
                <Link className="adm-rowlink" href={`/admin/applicants/${a.id}${query}`}>{fullName(a)}</Link>
                <div className="adm-sub">
                  {a.id}{a.values.nickname && ` · ${a.values.nickname}`}
                  {!!a.duplicates?.length && <span className="adm-flag">น่าจะซ้ำกับ {a.duplicates.map((d) => d.id).join(", ")}</span>}
                </div>
              </td>
              <td data-hide="phone">{a.values.grade}<div className="adm-sub">{a.values.school}</div></td>
              <td>
                <Status status={a.status} rank={a.waitlistRank} />
                {a.status === "accepted" && <div className="adm-sub">{{ "": "รอยืนยันสิทธิ์", confirmed: "ยืนยันแล้ว", declined: "สละสิทธิ์", expired: "เลยกำหนด" }[a.confirmation ?? ""]}</div>}
              </td>
              <td className="adm-num" data-hide="phone">{a.score ?? <span className="adm-none">ยังไม่ให้</span>}</td>
              <td data-hide="phone">{when(a.submittedAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

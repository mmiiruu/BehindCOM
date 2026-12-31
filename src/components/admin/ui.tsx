"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { MouseEvent, ReactNode } from "react";
import { Notice } from "@/components/Notice";
import { STATUS_LABELS } from "@/lib/admin/permissions";
import type { ApplicantRecord, ApplicationStatus, Confirmation } from "@/lib/admin/types";
import { dayText, MONTHS_SHORT } from "@/lib/dates";

const PATHS = {
  back: "m14.5 6-6 6 6 6",
  next: "m9.5 6 6 6-6 6",
  refresh: "M19.5 12a7.5 7.5 0 1 1-2.3-5.4M19.5 3.5v4h-4",
  download: "M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14",
};
export const Icon = ({ name }: { name: keyof typeof PATHS }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={PATHS[name]} /></svg>;

/** "2026-12-22 17:46:57" เป็น "22 ธ.ค. 17:46" ส่วนวันที่อย่างเดียวได้ "22 ธันวาคม 2569" */
export function when(at = "") {
  const m = /^\d{4}-(\d{2})-(\d{2})(?: (\d{2}:\d{2}))?/.exec(at);
  if (!m) return at;
  return m[3] ? `${Number(m[2])} ${MONTHS_SHORT[Number(m[1]) - 1]} ${m[3]}` : dayText(at);
}
const clock = (ms: number) => new Date(ms).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" });
export const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Bangkok" });

export const fullName = (a: ApplicantRecord) => [`${a.values.prefix ?? ""}${a.values.firstName ?? ""}`, a.values.lastName].filter(Boolean).join(" ") || "ไม่ได้ระบุชื่อ";

const TONES: Record<ApplicationStatus, string> = { pending: "muted", reviewing: "info", accepted: "success", waitlist: "warn", rejected: "danger" };
const ANSWERS: Record<Confirmation, string> = { "": "รอยืนยันสิทธิ์", confirmed: "ยืนยันแล้ว", declined: "สละสิทธิ์", expired: "เลยกำหนด" };

export function Status({ status, rank }: { status: ApplicationStatus; rank?: number | null }) {
  return <span className={`chip chip--${TONES[status]}`}>{STATUS_LABELS[status]}{status === "waitlist" && rank ? ` ลำดับ ${rank}` : ""}</span>;
}

export function Head({ title, note, children }: { title: ReactNode; note?: ReactNode; children?: ReactNode }) {
  return (
    <header className="page-head adm-head">
      <div>
        <p className="kicker">Staff only</p>
        <h1 className="page-title">{title}</h1>
        {note && <p className="page-lead">{note}</p>}
      </div>
      {children && <div className="adm-head__side">{children}</div>}
    </header>
  );
}

/** บอกว่าข้อมูลที่เห็นเป็นของเมื่อไร และกดดึงใหม่ได้ */
export function Freshness({ at, busy, error, reload }: { at: number; busy: boolean; error?: string; reload: () => void }) {
  return (
    <>
      <span role="status">{busy ? "กำลังอัปเดต" : error ? "อัปเดตไม่สำเร็จ" : at ? `อัปเดต ${clock(at)}` : ""}</span>
      <button className="button button--small adm-iconbtn" type="button" disabled={busy} onClick={reload} aria-label="ดึงข้อมูลล่าสุด" data-busy={busy || undefined}>
        <Icon name="refresh" />
      </button>
    </>
  );
}

export const Loading = ({ label = "กำลังโหลดข้อมูลจาก Google Sheet…" }: { label?: string }) => <div className="loading" role="status">{label}</div>;

export function Problem({ message, retry }: { message: string; retry?: () => void }) {
  return (
    <Notice tone="danger" role="alert">
      {message}
      {retry && <><br /><button className="button button--small" type="button" onClick={retry}>ลองใหม่</button></>}
    </Notice>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <section className="card adm-empty">
      <h2 className="card__title">{title}</h2>
      {children}
    </section>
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
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th scope="col">ชื่อ-นามสกุล</th>
            <th scope="col">ระดับชั้น</th>
            <th scope="col">โรงเรียน</th>
            <th scope="col">จังหวัด</th>
            <th scope="col">คะแนน</th>
            <th scope="col">ส่งเมื่อ</th>
            <th scope="col">สถานะ</th>
          </tr>
        </thead>
        <tbody>
          {items.map((a) => (
            <tr key={a.id} onClick={(e) => open(e, `/admin/applicants/${a.id}${query}`)}>
              <td className="who">
                <Link className="open" href={`/admin/applicants/${a.id}${query}`}>
                  <b>{fullName(a)}</b>
                  <small>{[a.id, a.values.nickname, a.email].filter(Boolean).join(" · ")}</small>
                </Link>
                {!!a.duplicates?.length && <span className="sample">น่าจะซ้ำกับ {a.duplicates.map((d) => d.id).join(", ")}</span>}
              </td>
              <td>{a.values.grade || "–"}</td>
              <td>{a.values.school || "–"}</td>
              <td>{a.values.province || "–"}</td>
              <td>{a.score ?? "–"}</td>
              <td>{when(a.submittedAt)}</td>
              <td className="who">
                <Status status={a.status} rank={a.waitlistRank} />
                {a.status === "accepted" && <small className="adm-answered">{ANSWERS[a.confirmation ?? ""]}</small>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

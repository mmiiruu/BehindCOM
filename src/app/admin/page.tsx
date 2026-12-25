"use client";

import Link from "next/link";
import { ApplicantTable, Empty, Freshness, Head, Problem, Skeleton, today, when } from "@/components/admin/ui";
import { useApplicants, useSettings } from "@/lib/admin/data";
import { STATUS_LABELS } from "@/lib/admin/permissions";
import { statsOf } from "@/lib/admin/records";
import type { ApplicationStatus, CampSettings } from "@/lib/admin/types";

const ORDER: ApplicationStatus[] = ["pending", "reviewing", "accepted", "waitlist", "rejected"];

function intake(s: CampSettings) {
  const late = !!s.closeAt && s.closeAt < today();
  const result = s.announce ? "ประกาศผลแล้ว" : "ยังไม่ประกาศผล";
  if (!s.open || late) return `ปิดรับสมัครแล้ว ${result}`;
  return s.closeAt ? `เปิดรับสมัครถึง ${when(s.closeAt)}` : "เปิดรับสมัครอยู่ ยังไม่ได้กำหนดวันปิดรับ";
}

export default function AdminDashboardPage() {
  const { data: items, reload, ...state } = useApplicants();
  const { data: settings } = useSettings();

  return (
    <>
      <Head title="ภาพรวม" note={settings ? intake(settings) : "\u00a0"}>
        <Freshness {...state} reload={() => void reload()} />
      </Head>
      {items ? <Overview items={items} /> : state.error ? <Problem message={state.error} retry={() => void reload()} /> : <Skeleton />}
    </>
  );
}

function Overview({ items }: { items: Parameters<typeof statsOf>[0] }) {
  if (!items.length)
    return (
      <Empty title="ยังไม่มีใบสมัคร">
        <p>เมื่อน้องส่งใบสมัคร รายชื่อและจำนวนจะขึ้นที่หน้านี้</p>
        <Link className="btn btn--quiet btn--small" href="/admin/settings">ตรวจวันเปิดและปิดรับ</Link>
      </Empty>
    );

  const s = statsOf(items);
  const duplicates = items.filter((a) => a.duplicates?.length).length;
  const todo = [
    { n: s.byStatus.pending, label: "ใบรอตรวจ", href: "?status=pending&sort=oldest" },
    { n: duplicates, label: "ใบที่น่าจะซ้ำ", href: "?duplicates=1" },
    { n: s.byConfirmation.waiting, label: "คนที่ยังไม่ยืนยันสิทธิ์", href: "?confirmation=waiting" },
    { n: s.byConfirmation.expired, label: "คนที่เลยกำหนดยืนยัน", href: "?confirmation=expired" },
  ].filter((t) => t.n);

  return (
    <>
      <section className="adm-pipe" aria-labelledby="pipe">
        <h2 id="pipe">ใบสมัคร {s.totalApplicants} ใบ</h2>
        <div className="adm-pipe__bar" aria-hidden="true">
          {ORDER.filter((k) => s.byStatus[k]).map((k) => <span key={k} className={`adm-dot--${k}`} style={{ flexGrow: s.byStatus[k] }} />)}
        </div>
        <ul>
          {ORDER.map((k) => (
            <li key={k}>
              <Link href={`/admin/applicants?status=${k}`}>
                <i className={`adm-dot adm-dot--${k}`} aria-hidden="true" />
                <span>{STATUS_LABELS[k]}</span>
                <b>{s.byStatus[k]}</b>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="adm-cols">
        <section aria-labelledby="todo">
          <h2 id="todo">งานที่รออยู่</h2>
          {todo.length ? (
            <ul className="adm-todo">
              {todo.map((t) => (
                <li key={t.label}><Link href={`/admin/applicants${t.href}`}><b>{t.n}</b><span>{t.label}</span></Link></li>
              ))}
            </ul>
          ) : (
            <p className="adm-soft">ไม่มีงานค้าง</p>
          )}
          <p className="adm-soft">
            ให้คะแนนแล้ว {s.scoredCount} จาก {s.totalApplicants} ใบ{s.averageScore !== null && ` เฉลี่ย ${s.averageScore} คะแนน`}
          </p>
        </section>
        <Tally title="ชั้นเรียน" rows={s.byGrade} total={s.totalApplicants} />
        <Tally title="แผนการเรียน" rows={s.byTrack} total={s.totalApplicants} />
      </div>

      <section aria-labelledby="recent">
        <div className="adm-sechead">
          <h2 id="recent">ส่งเข้ามาล่าสุด</h2>
          <Link href="/admin/applicants">ดูทั้งหมด</Link>
        </div>
        <ApplicantTable items={s.recentApplicants} />
      </section>
    </>
  );
}

function Tally({ title, rows, total }: { title: string; rows: { label: string; count: number }[]; total: number }) {
  return (
    <section>
      <h2>{title}</h2>
      <dl className="adm-tally">
        {rows.map((r) => (
          <div key={r.label}>
            <dt>{r.label}</dt>
            <dd>{r.count}</dd>
            <span aria-hidden="true"><i style={{ width: `${(r.count / total) * 100}%` }} /></span>
          </div>
        ))}
      </dl>
    </section>
  );
}

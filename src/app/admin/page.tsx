"use client";

import Link from "next/link";
import { ApplicantTable, Empty, Freshness, Head, Loading, Problem, today, when } from "@/components/admin/ui";
import { useApplicants, useSettings } from "@/lib/admin/data";
import { STATUS_LABELS } from "@/lib/admin/permissions";
import { statsOf } from "@/lib/admin/records";
import type { ApplicantRecord, ApplicationStatus, CampSettings } from "@/lib/admin/types";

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
      {items ? <Overview items={items} /> : state.error ? <Problem message={state.error} retry={() => void reload()} /> : <Loading />}
    </>
  );
}

function Overview({ items }: { items: ApplicantRecord[] }) {
  if (!items.length)
    return (
      <Empty title="ยังไม่มีใบสมัคร">
        <p className="card__sub">เมื่อน้องส่งใบสมัคร รายชื่อและจำนวนจะขึ้นที่หน้านี้</p>
        <div className="actions"><Link className="button button--small" href="/admin/settings">ตรวจวันเปิดและปิดรับ</Link></div>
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
      <nav className="stats" aria-label="จำนวนใบสมัครตามสถานะ">
        <Link className="stat" href="/admin/applicants"><b>{s.totalApplicants}</b><span>ทั้งหมด</span></Link>
        {ORDER.map((k) => (
          <Link key={k} className="stat" href={`/admin/applicants?status=${k}`}><b>{s.byStatus[k]}</b><span>{STATUS_LABELS[k]}</span></Link>
        ))}
      </nav>

      <div className="adm-cols">
        <section className="card" aria-labelledby="todo">
          <h2 className="card__title" id="todo">งานที่รออยู่</h2>
          {todo.length ? (
            <ul className="adm-todo">
              {todo.map((t) => (
                <li key={t.label}><Link href={`/admin/applicants${t.href}`}><b>{t.n}</b><span>{t.label}</span></Link></li>
              ))}
            </ul>
          ) : (
            <p className="card__sub">ไม่มีงานค้าง</p>
          )}
          <p className="card__sub">
            ให้คะแนนแล้ว {s.scoredCount} จาก {s.totalApplicants} ใบ{s.averageScore !== null && ` เฉลี่ย ${s.averageScore} คะแนน`}
          </p>
        </section>
        <Tally title="ชั้นเรียน" rows={s.byGrade} total={s.totalApplicants} />
        <Tally title="แผนการเรียน" rows={s.byTrack} total={s.totalApplicants} />
      </div>

      <section aria-labelledby="recent">
        <div className="adm-sechead">
          <h2 className="card__title" id="recent">ส่งเข้ามาล่าสุด</h2>
          <Link className="button button--quiet button--small" href="/admin/applicants">ดูทั้งหมด</Link>
        </div>
        <ApplicantTable items={s.recentApplicants} />
      </section>
    </>
  );
}

function Tally({ title, rows, total }: { title: string; rows: { label: string; count: number }[]; total: number }) {
  return (
    <section className="card">
      <h2 className="card__title">{title}</h2>
      <dl className="adm-tally">
        {rows.map((r) => (
          <div key={r.label}>
            <dt>{r.label}</dt>
            <dd>{r.count}</dd>
            <span className="progress" aria-hidden="true"><span style={{ width: `${(r.count / total) * 100}%` }} /></span>
          </div>
        ))}
      </dl>
    </section>
  );
}

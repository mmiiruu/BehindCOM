"use client";

import { useViewer } from "@/components/admin/AdminShell";
import { downloadCsv } from "@/components/admin/csv";
import { ExpirePanel } from "@/components/admin/ExpirePanel";
import { ApplicantTable, Empty, Freshness, Head, Icon, Loading, Problem } from "@/components/admin/ui";
import { WaitlistPanel } from "@/components/admin/WaitlistPanel";
import { toast } from "@/components/Feedback";
import { refreshApplicants, useApplicants, useFilters } from "@/lib/admin/data";
import { allFields, provinceOptions } from "@/lib/admin/fields";
import { CONFIRMATION_LABELS, STATUS_LABELS } from "@/lib/admin/permissions";
import { queryApplicants } from "@/lib/admin/records";
import type { ApplicationStatus } from "@/lib/admin/types";

const TABS: (ApplicationStatus | "all")[] = ["all", "pending", "reviewing", "accepted", "waitlist", "rejected"];
const GRADES = allFields.find((f) => f.id === "grade")?.options ?? [];

export default function AdminApplicantsPage() {
  const { role } = useViewer();
  const { data: all, reload, ...state } = useApplicants();
  const { filters, search, change, setSearch, query } = useFilters();
  // การ์ดสถานะนับจากตัวกรองอื่นที่เลือกอยู่ ตัวเลขจึงตรงกับที่จะเห็นเมื่อกด
  const pool = all && queryApplicants(all, { ...filters, status: "all", search });
  const items = pool?.filter((a) => filters.status === "all" || a.status === filters.status);
  const narrowed = !!query || !!search;
  const reset = () => {
    setSearch("");
    history.replaceState(null, "", location.pathname);
  };
  const save = () => {
    if (!items?.length) return;
    downloadCsv(items);
    toast(`ดาวน์โหลด ${items.length} ใบสมัครแล้ว`, "success");
  };

  return (
    <>
      <Head title="จัดการใบสมัคร" note="ดูใบสมัคร ค้นหา ตั้งสถานะผลการคัดเลือก และดาวน์โหลดเป็นไฟล์ CSV">
        <Freshness {...state} reload={() => void reload()} />
      </Head>

      <div className="stats" role="group" aria-label="กรองตามสถานะ">
        {TABS.map((t) => (
          <button key={t} className="stat" type="button" aria-pressed={filters.status === t} onClick={() => change({ status: t })}>
            <b>{pool ? pool.filter((a) => t === "all" || a.status === t).length : "–"}</b>
            <span>{t === "all" ? "ทั้งหมด" : STATUS_LABELS[t]}</span>
          </button>
        ))}
      </div>

      <div className="toolbar">
        <input className="input input--search" type="search" autoComplete="off" aria-label="ค้นหาผู้สมัคร" placeholder="ค้นหาชื่อ เลขที่ อีเมล หรือโรงเรียน…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className="input" aria-label="กรองตามชั้นเรียน" value={filters.grade} onChange={(e) => change({ grade: e.target.value })}>
          <option value="all">ทุกระดับชั้น</option>
          {GRADES.map((g) => <option key={g}>{g}</option>)}
        </select>
        {provinceOptions.length > 0 && (
          <select className="input" aria-label="กรองตามจังหวัด" value={filters.province} onChange={(e) => change({ province: e.target.value })}>
            <option value="all">ทุกจังหวัด</option>
            {provinceOptions.map((p) => <option key={p}>{p}</option>)}
          </select>
        )}
        <select className="input" aria-label="กรองตามการยืนยันสิทธิ์" value={filters.confirmation} onChange={(e) => change({ confirmation: e.target.value })}>
          <option value="all">ทุกการตอบรับ</option>
          <option value="waiting">{CONFIRMATION_LABELS[""]}</option>
          <option value="confirmed">{CONFIRMATION_LABELS.confirmed}</option>
          <option value="declined">{CONFIRMATION_LABELS.declined}</option>
          <option value="expired">{CONFIRMATION_LABELS.expired}</option>
        </select>
        <select className="input" aria-label="เรียงลำดับ" value={filters.sort} onChange={(e) => change({ sort: e.target.value })}>
          <option value="newest">ส่งล่าสุดก่อน</option>
          <option value="oldest">ส่งก่อนอยู่บน</option>
          <option value="score_desc">คะแนนมากไปน้อย</option>
          <option value="score_asc">คะแนนน้อยไปมาก</option>
          <option value="id_asc">เลขที่ใบสมัคร</option>
          <option value="rank_asc">ลำดับสำรอง</option>
        </select>
        <label className="check-row">
          <input type="checkbox" checked={filters.duplicatesOnly} onChange={(e) => change({ duplicates: e.target.checked ? "1" : "" })} />
          เฉพาะที่น่าจะซ้ำ
        </label>
        <button className="button button--small" type="button" disabled={!items?.length} onClick={save}><Icon name="download" />ดาวน์โหลด CSV</button>
        {narrowed && <button className="button button--small button--quiet" type="button" onClick={reset}>ล้างตัวกรอง</button>}
        {all && <p className="count" aria-live="polite">แสดง {items?.length} จาก {all.length} ใบสมัคร</p>}
      </div>

      {role === "admin" && filters.status === "waitlist" && <WaitlistPanel onDone={() => void refreshApplicants()} />}
      {role === "admin" && filters.confirmation === "expired" && !!items?.length && <ExpirePanel onDone={() => void refreshApplicants()} />}

      {items?.length ? (
        <ApplicantTable items={items} query={query} />
      ) : items ? (
        <Empty title={all?.length ? "ไม่พบใบสมัครที่ตรงกับตัวกรอง" : "ยังไม่มีใบสมัคร"}>
          {all?.length ? (
            <div className="actions"><button className="button button--small" type="button" onClick={reset}>ล้างตัวกรอง</button></div>
          ) : (
            <p className="card__sub">เมื่อน้องส่งใบสมัคร รายชื่อจะขึ้นที่นี่</p>
          )}
        </Empty>
      ) : state.error ? (
        <Problem message={state.error} retry={() => void reload()} />
      ) : (
        <Loading />
      )}
    </>
  );
}

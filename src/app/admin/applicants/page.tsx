"use client";

import { useViewer } from "@/components/admin/AdminShell";
import { ExpirePanel } from "@/components/admin/ExpirePanel";
import { ApplicantTable, Empty, Freshness, Head, Icon, Problem, Skeleton } from "@/components/admin/ui";
import { WaitlistPanel } from "@/components/admin/WaitlistPanel";
import { refreshApplicants, useApplicants, useFilters } from "@/lib/admin/data";
import { provinceOptions } from "@/lib/admin/fields";
import { CONFIRMATION_LABELS, STATUS_LABELS } from "@/lib/admin/permissions";
import { queryApplicants } from "@/lib/admin/records";
import type { ApplicationStatus } from "@/lib/admin/types";

const TABS: (ApplicationStatus | "all")[] = ["all", "pending", "reviewing", "accepted", "waitlist", "rejected"];

export default function AdminApplicantsPage() {
  const { role } = useViewer();
  const { data: all, reload, ...state } = useApplicants();
  const { filters, search, change, setSearch, query } = useFilters();
  // แท็บสถานะนับจากตัวกรองอื่นที่เลือกอยู่ ตัวเลขจึงตรงกับที่จะเห็นเมื่อกด
  const pool = all && queryApplicants(all, { ...filters, status: "all", search });
  const items = pool?.filter((a) => filters.status === "all" || a.status === filters.status);
  const narrowed = !!query || !!search;
  const reset = () => {
    setSearch("");
    history.replaceState(null, "", location.pathname);
  };

  return (
    <>
      <Head title="ผู้สมัคร">
        <Freshness {...state} reload={() => void reload()} />
      </Head>

      <div className="adm-tabs" role="group" aria-label="กรองตามสถานะ">
        {TABS.map((t) => (
          <button key={t} type="button" aria-pressed={filters.status === t} onClick={() => change({ status: t })}>
            {t === "all" ? "ทั้งหมด" : STATUS_LABELS[t]}
            <b>{pool ? pool.filter((a) => t === "all" || a.status === t).length : ""}</b>
          </button>
        ))}
      </div>

      <div className="adm-filters">
        <label className="adm-search">
          <Icon name="search" />
          <input type="search" aria-label="ค้นหาผู้สมัคร" placeholder="ชื่อ เลขที่ อีเมล หรือโรงเรียน" value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
        <select className="adm-select" aria-label="กรองตามชั้นเรียน" value={filters.grade} onChange={(e) => change({ grade: e.target.value })}>
          <option value="all">ทุกชั้นเรียน</option>
          {["ม.4", "ม.5", "ม.6", "เทียบเท่า"].map((g) => <option key={g}>{g}</option>)}
        </select>
        {provinceOptions.length > 0 && (
          <select className="adm-select" aria-label="กรองตามจังหวัด" value={filters.province} onChange={(e) => change({ province: e.target.value })}>
            <option value="all">ทุกจังหวัด</option>
            {provinceOptions.map((p) => <option key={p}>{p}</option>)}
          </select>
        )}
        <select className="adm-select" aria-label="กรองตามการยืนยันสิทธิ์" value={filters.confirmation} onChange={(e) => change({ confirmation: e.target.value })}>
          <option value="all">ทุกการตอบรับ</option>
          <option value="waiting">{CONFIRMATION_LABELS[""]}</option>
          <option value="confirmed">{CONFIRMATION_LABELS.confirmed}</option>
          <option value="declined">{CONFIRMATION_LABELS.declined}</option>
          <option value="expired">{CONFIRMATION_LABELS.expired}</option>
        </select>
        <select className="adm-select" aria-label="เรียงลำดับ" value={filters.sort} onChange={(e) => change({ sort: e.target.value })}>
          <option value="newest">ส่งล่าสุดก่อน</option>
          <option value="oldest">ส่งก่อนอยู่บน</option>
          <option value="score_desc">คะแนนมากไปน้อย</option>
          <option value="score_asc">คะแนนน้อยไปมาก</option>
          <option value="id_asc">เลขที่ใบสมัคร</option>
          <option value="rank_asc">ลำดับสำรอง</option>
        </select>
        <label className="adm-check">
          <input type="checkbox" checked={filters.duplicatesOnly} onChange={(e) => change({ duplicates: e.target.checked ? "1" : "" })} />
          เฉพาะที่น่าจะซ้ำ
        </label>
        {narrowed && <button className="adm-textbtn" type="button" onClick={reset}>ล้างตัวกรอง</button>}
      </div>

      {role === "admin" && filters.status === "waitlist" && <WaitlistPanel onDone={() => void refreshApplicants()} />}
      {role === "admin" && filters.confirmation === "expired" && !!items?.length && <ExpirePanel onDone={() => void refreshApplicants()} />}

      {items?.length ? (
        <ApplicantTable items={items} query={query} />
      ) : items ? (
        <Empty title={all?.length ? "ไม่มีใบสมัครที่ตรงกับตัวกรอง" : "ยังไม่มีใบสมัคร"}>
          {all?.length ? (
            <button className="btn btn--quiet btn--small" type="button" onClick={reset}>ล้างตัวกรอง</button>
          ) : (
            <p>เมื่อน้องส่งใบสมัคร รายชื่อจะขึ้นที่นี่</p>
          )}
        </Empty>
      ) : state.error ? (
        <Problem message={state.error} retry={() => void reload()} />
      ) : (
        <Skeleton rows={8} />
      )}
    </>
  );
}

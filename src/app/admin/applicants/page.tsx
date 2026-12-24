"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { STATUS_LABELS } from "@/lib/admin/permissions";
import { adminService } from "@/lib/admin/service";
import type { ApplicantRecord, ApplicantSort, ApplicationStatus } from "@/lib/admin/types";

export default function AdminApplicantsPage() {
  return (
    <AdminShell>
      {() => <ApplicantsContent />}
    </AdminShell>
  );
}

function ApplicantsContent() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<ApplicationStatus | "all">("all");
  const [grade, setGrade] = useState("all");
  const [sort, setSort] = useState<ApplicantSort>("newest");
  const [items, setItems] = useState<ApplicantRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [reloadTick, setReloadTick] = useState(0);

  const reload = () => {
    setLoading(true);
    setError("");
    setReloadTick((t) => t + 1);
  };

  useEffect(() => {
    let active = true;
    adminService
      .listApplicants({ search, status, grade, sort })
      .then((res) => {
        if (!active) return;
        setItems(res.items);
        setError("");
      })
      .catch((e) => {
        if (!active) return;
        setError(e instanceof Error ? e.message : "โหลดรายชื่อผู้สมัครไม่สำเร็จ");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [search, status, grade, sort, reloadTick]);

  return (
    <>
      <div className="adm-head">
        <div>
          <h1>จัดการผู้สมัคร</h1>
          <p>ค้นหา กรอง และเปิดดูคำตอบทั้งหมดของผู้สมัครแต่ละคน</p>
        </div>
      </div>

      <div className="adm-filters">
        <input
          className="adm-input"
          type="search"
          aria-label="ค้นหาผู้สมัคร"
          placeholder="ค้นหาเลขที่ ชื่อ ชื่อเล่น อีเมล หรือโรงเรียน..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="adm-select"
          aria-label="กรองตามสถานะ"
          value={status}
          onChange={(e) => setStatus(e.target.value as ApplicationStatus | "all")}
        >
          <option value="all">ทุกสถานะ</option>
          <option value="pending">{STATUS_LABELS.pending}</option>
          <option value="reviewing">{STATUS_LABELS.reviewing}</option>
          <option value="accepted">{STATUS_LABELS.accepted}</option>
          <option value="waitlist">{STATUS_LABELS.waitlist}</option>
          <option value="rejected">{STATUS_LABELS.rejected}</option>
        </select>
        <select
          className="adm-select"
          aria-label="กรองตามชั้นเรียน"
          value={grade}
          onChange={(e) => setGrade(e.target.value)}
        >
          <option value="all">ทุกชั้นเรียน</option>
          <option value="ม.4">ม.4</option>
          <option value="ม.5">ม.5</option>
          <option value="ม.6">ม.6</option>
          <option value="เทียบเท่า">เทียบเท่า</option>
        </select>
        <select
          className="adm-select"
          aria-label="เรียงลำดับ"
          value={sort}
          onChange={(e) => setSort(e.target.value as ApplicantSort)}
        >
          <option value="newest">ส่งล่าสุดก่อน</option>
          <option value="oldest">ส่งก่อนหน้า</option>
          <option value="score_desc">คะแนนมากไปน้อย</option>
          <option value="score_asc">คะแนนน้อยไปมาก</option>
          <option value="id_asc">เลขที่ใบสมัคร</option>
        </select>
      </div>

      {loading ? (
        <div className="adm-state">กำลังโหลดรายชื่อผู้สมัคร...</div>
      ) : error ? (
        <div className="adm-state adm-state--error">
          <p>{error}</p>
          <div className="adm-actions-row" style={{ justifyContent: "center" }}>
            <button className="btn btn--quiet btn--small" type="button" onClick={reload}>
              ลองใหม่
            </button>
          </div>
        </div>
      ) : items.length === 0 ? (
        <div className="adm-state">ไม่พบผู้สมัครที่ตรงกับเงื่อนไข</div>
      ) : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>เลขที่</th>
                <th>ชื่อ-นามสกุล</th>
                <th>ชั้น / โรงเรียน</th>
                <th>อีเมล</th>
                <th>สถานะ</th>
                <th>คะแนน</th>
                <th>ส่งเมื่อ</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {items.map((a) => (
                <tr key={a.id}>
                  <td>{a.id}</td>
                  <td>
                    {a.values.firstName} {a.values.lastName} ({a.values.nickname})
                  </td>
                  <td>
                    {a.values.grade} · {a.values.school}
                  </td>
                  <td>{a.email}</td>
                  <td>
                    <span className={`adm-badge adm-badge--${a.status}`}>
                      {STATUS_LABELS[a.status]}
                    </span>
                  </td>
                  <td>{a.score ?? "-"}</td>
                  <td>{a.submittedAt}</td>
                  <td>
                    <Link className="btn btn--quiet btn--small" href={`/admin/applicants/${a.id}`}>
                      ตรวจใบสมัคร
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

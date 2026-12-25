"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { STATUS_LABELS } from "@/lib/admin/permissions";
import { adminService } from "@/lib/admin/service";
import type { ApplicationStatus, DashboardStats } from "@/lib/admin/types";

const STATUS_ORDER: ApplicationStatus[] = ["pending", "reviewing", "accepted", "waitlist", "rejected"];

export default function AdminDashboardPage() {
  return (
    <AdminShell>
      {() => <DashboardContent />}
    </AdminShell>
  );
}

function DashboardContent() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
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
      .getDashboardStats()
      .then((data) => {
        if (!active) return;
        setStats(data);
        setError("");
      })
      .catch((e) => {
        if (!active) return;
        setError(e instanceof Error ? e.message : "โหลดข้อมูลภาพรวมไม่สำเร็จ");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadTick]);

  if (loading) return <div className="adm-state">กำลังโหลดข้อมูลภาพรวม...</div>;
  if (error) {
    return (
      <div className="adm-state adm-state--error">
        <p>{error}</p>
        <div className="adm-actions-row" style={{ justifyContent: "center" }}>
          <button className="btn btn--quiet btn--small" type="button" onClick={reload}>
            ลองใหม่
          </button>
        </div>
      </div>
    );
  }
  if (!stats) return <div className="adm-state">ยังไม่มีข้อมูลผู้สมัคร</div>;

  const total = Math.max(stats.totalApplicants, 1);

  return (
    <>
      <div className="adm-head">
        <div>
          <h1>ภาพรวมการรับสมัคร</h1>
          <p>สรุปสถิติผู้สมัคร สถานะการพิจารณา และใบสมัครล่าสุด</p>
        </div>
        <Link className="btn btn--small" href="/admin/applicants">
          ดูผู้สมัครทั้งหมด
        </Link>
      </div>

      <section className="adm-stats" aria-label="สถิติสรุป">
        <div className="adm-stat">
          <div className="adm-stat__label">ผู้สมัครทั้งหมด</div>
          <div className="adm-stat__value">{stats.totalApplicants}</div>
          <div className="adm-stat__sub">จำนวนใบสมัครที่ส่งเข้ามา</div>
        </div>
        <div className="adm-stat">
          <div className="adm-stat__label">รอตรวจ / กำลังพิจารณา</div>
          <div className="adm-stat__value">{stats.byStatus.pending + stats.byStatus.reviewing}</div>
          <div className="adm-stat__sub">
            รอตรวจ {stats.byStatus.pending} · กำลังพิจารณา {stats.byStatus.reviewing}
          </div>
        </div>
        <div className="adm-stat">
          <div className="adm-stat__label">ผ่านการคัดเลือก</div>
          <div className="adm-stat__value">{stats.byConfirmation.confirmed + stats.byConfirmation.waiting}</div>
          <div className="adm-stat__sub">สำรอง {stats.byStatus.waitlist} คน</div>
          <div className="adm-stat__sub">
            ยืนยันแล้ว {stats.byConfirmation.confirmed} · รอตอบ {stats.byConfirmation.waiting}
          </div>
          <div className="adm-stat__sub">
            ไม่นับสละสิทธิ์ {stats.byConfirmation.declined} · เลยกำหนด {stats.byConfirmation.expired}
          </div>
        </div>
        <div className="adm-stat">
          <div className="adm-stat__label">คะแนนเฉลี่ย</div>
          <div className="adm-stat__value">{stats.averageScore ?? "-"}</div>
          <div className="adm-stat__sub">ให้คะแนนแล้ว {stats.scoredCount} คน</div>
        </div>
      </section>

      <div className="adm-grid-2">
        <section className="adm-card">
          <div className="adm-card__head">
            <h2>สถานะใบสมัคร</h2>
          </div>
          <div className="adm-bars">
            {STATUS_ORDER.map((status) => {
              const count = stats.byStatus[status];
              const pct = Math.round((count / total) * 100);
              return (
                <div className="adm-bar-row" key={status}>
                  <div className="adm-bar-row__top">
                    <span>{STATUS_LABELS[status]}</span>
                    <span>{count} ({pct}%)</span>
                  </div>
                  <div className="adm-bar-row__track">
                    <div className="adm-bar-row__fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="adm-card">
          <div className="adm-card__head">
            <h2>สัดส่วนตามระดับชั้นและแผนการเรียน</h2>
          </div>
          <div className="adm-bars">
            {stats.byGrade.map((g) => {
              const pct = Math.round((g.count / total) * 100);
              return (
                <div className="adm-bar-row" key={g.label}>
                  <div className="adm-bar-row__top">
                    <span>ชั้น {g.label}</span>
                    <span>{g.count} ({pct}%)</span>
                  </div>
                  <div className="adm-bar-row__track">
                    <div className="adm-bar-row__fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
            {stats.byTrack.map((t) => {
              const pct = Math.round((t.count / total) * 100);
              return (
                <div className="adm-bar-row" key={t.label}>
                  <div className="adm-bar-row__top">
                    <span>แผน {t.label}</span>
                    <span>{t.count} ({pct}%)</span>
                  </div>
                  <div className="adm-bar-row__track">
                    <div className="adm-bar-row__fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <section className="adm-card adm-card--mt">
        <div className="adm-card__head">
          <h2>ผู้สมัครล่าสุด</h2>
          <Link className="btn btn--quiet btn--small" href="/admin/applicants">
            จัดการใบสมัคร
          </Link>
        </div>
        {stats.recentApplicants.length === 0 ? (
          <div className="adm-state">ยังไม่มีผู้สมัคร</div>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>เลขที่</th>
                  <th>ชื่อ-นามสกุล</th>
                  <th>โรงเรียน</th>
                  <th>สถานะ</th>
                  <th>คะแนน</th>
                  <th>ส่งเมื่อ</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {stats.recentApplicants.map((a) => (
                  <tr key={a.id}>
                    <td>{a.id}</td>
                    <td>
                      {a.values.firstName} {a.values.lastName} ({a.values.nickname})
                    </td>
                    <td>{a.values.school}</td>
                    <td>
                      <span className={`adm-badge adm-badge--${a.status}`}>
                        {STATUS_LABELS[a.status]}
                      </span>
                    </td>
                    <td>{a.score ?? "-"}</td>
                    <td>{a.submittedAt}</td>
                    <td>
                      <Link className="btn btn--quiet btn--small" href={`/admin/applicants/${a.id}`}>
                        ดูรายละเอียด
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { AnswerEditor } from "@/components/admin/AnswerEditor";
import { AuditHistory } from "@/components/admin/AuditHistory";
import { WaitlistRank } from "@/components/admin/WaitlistRank";
import { consents, display, isVisible, steps } from "@/form";
import {
  canDecideStatus,
  canEditOrDeleteApplicant,
  canScoreApplicant,
  CONFIRMATION_LABELS,
  STATUS_LABELS,
} from "@/lib/admin/permissions";
import { photoField } from "@/lib/admin/fields";
import { adminService } from "@/lib/admin/service";
import type { ApplicantRecord, ApplicationStatus, UserRole } from "@/lib/admin/types";

function getYoutubeEmbedUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    if (host === "youtu.be") {
      const id = parsed.pathname.slice(1).split("/")[0];
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (host.endsWith("youtube.com")) {
      if (/^\/(shorts|live)\//.test(parsed.pathname)) {
        const id = parsed.pathname.split("/")[2];
        return id ? `https://www.youtube.com/embed/${id}` : null;
      }
      const id = parsed.searchParams.get("v");
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    return null;
  } catch {
    return null;
  }
}

function AdminApplicantDetailInner() {
  const params = useParams<{ id: string }>();
  return (
    <AdminShell>
      {(user) => <ApplicantDetailContent id={params.id} role={user.role} />}
    </AdminShell>
  );
}

export default function AdminApplicantDetailPage() {
  return (
    <Suspense fallback={<div className="adm-main"><div className="adm-state">กำลังโหลด...</div></div>}>
      <AdminApplicantDetailInner />
    </Suspense>
  );
}

function ApplicantDetailContent({ id, role }: { id: string; role: UserRole }) {
  const router = useRouter();
  const [applicant, setApplicant] = useState<ApplicantRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [score, setScore] = useState("");
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState<ApplicationStatus>("pending");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [editingAll, setEditingAll] = useState(false);

  const [editing, setEditing] = useState(false);
  const [editFirst, setEditFirst] = useState("");
  const [editLast, setEditLast] = useState("");
  const [editSchool, setEditSchool] = useState("");

  const [reloadTick, setReloadTick] = useState(0);

  const reload = () => {
    setLoading(true);
    setError("");
    setReloadTick((t) => t + 1);
  };

  useEffect(() => {
    let active = true;
    adminService
      .getApplicant(id)
      .then((data) => {
        if (!active) return;
        setApplicant(data);
        setError("");
        if (data) {
          setScore(data.score !== null ? String(data.score) : "");
          setNotes(data.reviewerNotes);
          setStatus(data.status);
          setEditFirst(data.values.firstName ?? "");
          setEditLast(data.values.lastName ?? "");
          setEditSchool(data.values.school ?? "");
        }
      })
      .catch((e) => {
        if (!active) return;
        setError(e instanceof Error ? e.message : "โหลดข้อมูลใบสมัครไม่สำเร็จ");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, reloadTick]);

  const handleSaveReview = async () => {
    if (!applicant || !canScoreApplicant(role)) return;
    setSaving(true);
    setNotice("");
    try {
      const parsedScore = score.trim() === "" ? null : Number(score);
      if (parsedScore !== null && (Number.isNaN(parsedScore) || parsedScore < 0 || parsedScore > 100)) {
        setNotice("คะแนนต้องอยู่ระหว่าง 0 ถึง 100");
        setSaving(false);
        return;
      }
      const updated = await adminService.updateApplicantReview(applicant.id, {
        score: parsedScore,
        reviewerNotes: notes,
        base: { score: applicant.score, reviewerNotes: applicant.reviewerNotes },
      });
      setApplicant({ ...updated, duplicates: applicant.duplicates });
      setNotice("บันทึกคะแนนและความเห็นแล้ว");
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "บันทึกไม่สำเร็จ");
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (nextStatus: ApplicationStatus) => {
    if (!applicant || !canDecideStatus(role)) return;
    if (applicant.confirmation && !confirm(`น้องตอบรับไว้แล้ว (${CONFIRMATION_LABELS[applicant.confirmation]}) เปลี่ยนสถานะแล้วคำตอบนี้จะถูกล้าง ทำต่อไหม`)) return;
    setSaving(true);
    setNotice("");
    try {
      const updated = await adminService.updateApplicantStatus(applicant.id, nextStatus);
      setApplicant({ ...updated, duplicates: applicant.duplicates });
      setStatus(updated.status);
      setNotice(`อัปเดตสถานะเป็น "${STATUS_LABELS[nextStatus]}" แล้ว`);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "อัปเดตสถานะไม่สำเร็จ");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEdit = async () => {
    if (!applicant || !canEditOrDeleteApplicant(role)) return;
    setSaving(true);
    setNotice("");
    try {
      const updated = await adminService.updateApplicantValues(applicant.id, {
        firstName: editFirst.trim(),
        lastName: editLast.trim(),
        school: editSchool.trim(),
      });
      setApplicant(updated);
      setEditing(false);
      setNotice("แก้ไขข้อมูลผู้สมัครแล้ว");
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "แก้ไขข้อมูลไม่สำเร็จ");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!applicant || !canEditOrDeleteApplicant(role)) return;
    if (!confirm(`ยืนยันการลบใบสมัคร ${applicant.id} (${applicant.values.firstName} ${applicant.values.lastName})?`)) {
      return;
    }
    setSaving(true);
    try {
      await adminService.deleteApplicant(applicant.id);
      router.push("/admin/applicants");
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "ลบใบสมัครไม่สำเร็จ");
      setSaving(false);
    }
  };

  if (loading) return <div className="adm-state">กำลังโหลดข้อมูลใบสมัคร...</div>;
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
  if (!applicant) {
    return (
      <div className="adm-state">
        <p>ไม่พบใบสมัครรหัส {id}</p>
        <div className="adm-actions-row" style={{ justifyContent: "center" }}>
          <Link className="btn btn--quiet btn--small" href="/admin/applicants">
            กลับหน้ารายชื่อ
          </Link>
        </div>
      </div>
    );
  }

  const videoUrl = applicant.values.clip ?? "";
  const embedUrl = videoUrl ? getYoutubeEmbedUrl(videoUrl) : null;

  return (
    <>
      <div className="adm-head">
        <div>
          <Link className="btn btn--quiet btn--small" href="/admin/applicants">
            ← กลับหน้ารายชื่อ
          </Link>
          <h1 style={{ marginTop: "var(--space-sm)" }}>
            {applicant.id}: {applicant.values.firstName} {applicant.values.lastName} ({applicant.values.nickname})
          </h1>
          <p>
            อีเมล: {applicant.email} · ส่งครั้งแรก: {applicant.submittedAt} · แก้ไขล่าสุด: {applicant.updatedAt}
          </p>
        </div>
        <span className={`adm-badge adm-badge--${applicant.status}`}>
          {STATUS_LABELS[applicant.status]}
        </span>
      </div>

      {!!applicant.duplicates?.length && (
        <div className="adm-warn" role="status">
          <strong>ใบสมัครนี้น่าจะซ้ำ</strong>
          <ul>
            {applicant.duplicates.map((d) => (
              <li key={d.id}>
                <Link href={`/admin/applicants/${d.id}`}>{d.id}</Link> ตรงกันที่ {d.reasons.join(", ")}
              </li>
            ))}
          </ul>
        </div>
      )}

      {editingAll && canEditOrDeleteApplicant(role) && (
        <AnswerEditor
          applicant={applicant}
          onClose={() => setEditingAll(false)}
          onSaved={(updated) => {
            setApplicant(updated);
            setEditFirst(updated.values.firstName ?? "");
            setEditLast(updated.values.lastName ?? "");
            setEditSchool(updated.values.school ?? "");
            setEditingAll(false);
            setNotice("แก้ไขคำตอบผู้สมัครแล้ว");
          }}
        />
      )}

      <div className="adm-detail-grid">
        <div className="adm-detail-stack">
          {photoField && <section className="adm-card">
            <div className="adm-card__head">
              <h2>รูปถ่ายผู้สมัคร</h2>
            </div>
            {applicant.photoUrl ? (
              <div className="adm-photo-box">
                {/* eslint-disable-next-line @next/next/no-img-element -- รูปจาก Google Drive */}
                <img src={applicant.photoUrl} alt="รูปถ่ายผู้สมัคร" />
                <a className="btn btn--quiet btn--small" href={applicant.photoUrl} target="_blank" rel="noopener noreferrer">
                  เปิดรูปขนาดเต็ม
                </a>
              </div>
            ) : (
              <p style={{ color: "var(--color-soft)" }}>ยังไม่มีลิงก์รูปถ่ายในข้อมูลชุดนี้</p>
            )}
          </section>}

          <section className="adm-card">
            <div className="adm-card__head">
              <h2>คลิปวิดีโอแนะนำตัวและตอบคำถามทัศนคติ</h2>
            </div>
            {videoUrl ? (
              <>
                <p>
                  <a href={videoUrl} target="_blank" rel="noopener noreferrer" style={{ color: "var(--color-dawn)" }}>
                    {videoUrl}
                  </a>
                </p>
                {embedUrl && (
                  <div className="adm-video-frame">
                    <iframe
                      src={embedUrl}
                      title="วิดีโอแนะนำตัวผู้สมัคร"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                )}
              </>
            ) : (
              <p style={{ color: "var(--color-soft)" }}>ไม่ได้ระบุลิงก์วิดีโอ</p>
            )}
          </section>

          {steps.map((step) => (
            <section className="adm-card" key={step.title}>
              <div className="adm-card__head">
                <h2>{step.title}</h2>
              </div>
              <dl className="adm-dl">
                {step.fields
                  .filter((f) => f.type !== "photo" && isVisible(f, applicant.values))
                  .map((f) => (
                    <div className="adm-dl__row" key={f.id}>
                      <dt>{f.label}</dt>
                      <dd>{display(f, applicant.values[f.id]) || "ไม่ได้ระบุ"}</dd>
                    </div>
                  ))}
              </dl>
            </section>
          ))}

          <section className="adm-card">
            <div className="adm-card__head">
              <h2>ความยินยอม</h2>
            </div>
            <dl className="adm-dl">
              {consents.map((c) => (
                <div className="adm-dl__row" key={c.id}>
                  <dt>{c.short}</dt>
                  <dd>{applicant.consents[c.id] ? "ยินยอม" : "ไม่ยินยอม"}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>

        <aside className="adm-detail-stack">
          <section className="adm-card">
            <div className="adm-card__head">
              <h2>การประเมินและคัดเลือก</h2>
            </div>
            {!canScoreApplicant(role) ? (
              <div className="adm-qa-list">
                <div className="adm-qa">
                  <h3>คะแนน</h3>
                  <p>{applicant.score ?? "ยังไม่ได้ให้คะแนน"}</p>
                </div>
                <div className="adm-qa">
                  <h3>ความเห็นผู้คัดเลือก</h3>
                  <p>{applicant.reviewerNotes || "-"}</p>
                </div>
                <p style={{ color: "var(--color-soft)", fontSize: "var(--text-sm)" }}>
                  สิทธิ์ Reader สามารถดูข้อมูลได้เท่านั้น
                </p>
              </div>
            ) : (
              <div className="adm-qa-list">
                <div>
                  <label htmlFor="score-input" style={{ display: "block", marginBottom: "var(--space-2xs)" }}>
                    คะแนน (0–100)
                  </label>
                  <input
                    id="score-input"
                    className="adm-input"
                    type="number"
                    min={0}
                    max={100}
                    value={score}
                    onChange={(e) => setScore(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="notes-input" style={{ display: "block", marginBottom: "var(--space-2xs)" }}>
                    บันทึกความเห็นผู้คัดเลือก
                  </label>
                  <textarea
                    id="notes-input"
                    className="adm-textarea"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>
                <button className="btn btn--small" type="button" disabled={saving} onClick={handleSaveReview}>
                  {saving ? "กำลังบันทึก..." : "บันทึกคะแนนและความเห็น"}
                </button>
              </div>
            )}
            {notice && (
              <p style={{ marginTop: "var(--space-sm)", color: "var(--color-dawn)", fontSize: "var(--text-sm)" }}>
                {notice}
              </p>
            )}
          </section>

          {canDecideStatus(role) && (
            <section className="adm-card">
              <div className="adm-card__head">
                <h2>ตัดสินผลการสมัคร (Admin)</h2>
              </div>
              <select
                className="adm-select"
                aria-label="เปลี่ยนสถานะใบสมัคร"
                value={status}
                disabled={saving}
                onChange={(e) => handleStatusChange(e.target.value as ApplicationStatus)}
              >
                <option value="pending">{STATUS_LABELS.pending}</option>
                <option value="reviewing">{STATUS_LABELS.reviewing}</option>
                <option value="accepted">{STATUS_LABELS.accepted}</option>
                <option value="waitlist">{STATUS_LABELS.waitlist}</option>
                <option value="rejected">{STATUS_LABELS.rejected}</option>
              </select>
              <p className="adm-sub">ให้ผ่าน สำรอง หรือไม่ผ่าน ได้หลังปิดรับสมัครแล้ว</p>
              {applicant.status === "waitlist" && (
                <WaitlistRank
                  key={applicant.waitlistRank}
                  applicant={applicant}
                  onSaved={(updated) => {
                    setApplicant({ ...updated, duplicates: applicant.duplicates });
                    setNotice(`ตั้งเป็นตัวสำรองลำดับ ${updated.waitlistRank} แล้ว`);
                  }}
                />
              )}
              {applicant.status === "accepted" && (
                <p className="adm-sub">
                  {CONFIRMATION_LABELS[applicant.confirmation ?? ""]}
                  {applicant.confirmationAt ? ` เมื่อ ${applicant.confirmationAt}` : ""}
                  {applicant.confirmBy ? ` · ให้ยืนยันภายใน ${applicant.confirmBy}` : ""}
                </p>
              )}
            </section>
          )}

          {canEditOrDeleteApplicant(role) && (
            <section className="adm-card">
              <div className="adm-card__head">
                <h2>จัดการใบสมัคร (Admin)</h2>
              </div>
              {editing ? (
                <div className="adm-qa-list">
                  <div>
                    <label htmlFor="edit-first">ชื่อจริง</label>
                    <input id="edit-first" className="adm-input" value={editFirst} onChange={(e) => setEditFirst(e.target.value)} />
                  </div>
                  <div>
                    <label htmlFor="edit-last">นามสกุล</label>
                    <input id="edit-last" className="adm-input" value={editLast} onChange={(e) => setEditLast(e.target.value)} />
                  </div>
                  <div>
                    <label htmlFor="edit-school">โรงเรียน</label>
                    <input id="edit-school" className="adm-input" value={editSchool} onChange={(e) => setEditSchool(e.target.value)} />
                  </div>
                  <div className="adm-actions-row">
                    <button className="btn btn--small" type="button" disabled={saving} onClick={handleSaveEdit}>
                      บันทึก
                    </button>
                    <button className="btn btn--quiet btn--small" type="button" onClick={() => setEditing(false)}>
                      ยกเลิก
                    </button>
                  </div>
                </div>
              ) : (
                <div className="adm-actions-row">
                  <button className="btn btn--quiet btn--small" type="button" onClick={() => setEditing(true)}>
                    แก้ไขข้อมูลพื้นฐาน
                  </button>
                  <button className="btn btn--quiet btn--small" type="button" onClick={() => setEditingAll(true)}>
                    แก้ไขคำตอบทุกช่อง
                  </button>
                  <button className="btn btn--small adm-danger" type="button" disabled={saving} onClick={handleDelete}>
                    ลบใบสมัคร
                  </button>
                </div>
              )}
            </section>
          )}

          <AuditHistory id={applicant.id} version={applicant} />
        </aside>
      </div>
    </>
  );
}

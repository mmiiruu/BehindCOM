"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { useViewer } from "@/components/admin/AdminShell";
import { AnswerEditor } from "@/components/admin/AnswerEditor";
import { AuditHistory } from "@/components/admin/AuditHistory";
import { Empty, fullName, Icon, Problem, Skeleton, Status, today, when } from "@/components/admin/ui";
import { WaitlistRank } from "@/components/admin/WaitlistRank";
import { consents, display, isVisible, steps, type Field } from "@/form";
import { removedApplicant, savedApplicant, useApplicant, useApplicants, useFilters, useSettings } from "@/lib/admin/data";
import { photoField } from "@/lib/admin/fields";
import { canDecideStatus, canEditOrDeleteApplicant, canScoreApplicant, CONFIRMATION_LABELS, STATUS_LABELS } from "@/lib/admin/permissions";
import { queryApplicants } from "@/lib/admin/records";
import { adminService } from "@/lib/admin/service";
import type { ApplicantRecord, ApplicationStatus } from "@/lib/admin/types";

function youtubeEmbed(url: string) {
  try {
    const u = new URL(url);
    const host = u.hostname.toLowerCase();
    let id: string | null = null;
    if (host === "youtu.be") id = u.pathname.split("/")[1];
    else if (host === "youtube.com" || host.endsWith(".youtube.com")) id = /^\/(shorts|live)\//.test(u.pathname) ? u.pathname.split("/")[2] : u.searchParams.get("v");
    return id ? `https://www.youtube.com/embed/${encodeURIComponent(id)}` : null;
  } catch {
    return null;
  }
}

const anchor = (i: number) => `part-${i + 1}`;
const jump = (i: number) => (/^โจทย์ \d+/.exec(steps[i].nav ?? "") ?? [steps[i].title])[0];

export default function AdminApplicantDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: applicant, error, reload } = useApplicant(id);
  const { data: all } = useApplicants();
  const { filters, search, query } = useFilters();

  const row = all?.find((a) => a.id === id);
  const shown = applicant ?? row;
  const list = all ? queryApplicants(all, { ...filters, search }) : [];
  const at = list.findIndex((a) => a.id === id);
  const go = (a?: ApplicantRecord) => a && `/admin/applicants/${a.id}${query}`;
  const prev = go(list[at - 1]);
  const next = at < 0 ? undefined : go(list[at + 1]);

  return (
    <>
      <div className="adm-crumb">
        <Link href={`/admin/applicants${query}`}><Icon name="back" />รายชื่อผู้สมัคร</Link>
        {at >= 0 && (
          <nav aria-label="เลื่อนดูใบสมัคร">
            {prev ? <Link className="adm-iconbtn" href={prev} aria-label="ใบก่อนหน้า"><Icon name="back" /></Link> : <span className="adm-iconbtn" aria-hidden="true"><Icon name="back" /></span>}
            <span>{at + 1} จาก {list.length}</span>
            {next ? <Link className="adm-iconbtn" href={next} aria-label="ใบถัดไป"><Icon name="next" /></Link> : <span className="adm-iconbtn" aria-hidden="true"><Icon name="next" /></span>}
          </nav>
        )}
      </div>

      {applicant === null || (error && !applicant) ? (
        applicant === null ? (
          <Empty title={`ไม่พบใบสมัคร ${id}`}><p>อาจถูกลบไปแล้ว ดูได้ในหน้าที่ลบแล้ว</p></Empty>
        ) : (
          <Problem message={error!} retry={() => void reload()} />
        )
      ) : (
        <>
          {shown && (
            <div className="adm-head">
              <div>
                <h1>{fullName(shown)}{shown.values.nickname && ` (${shown.values.nickname})`}</h1>
                <p>
                  {shown.id} · {shown.email} · ส่ง {when(shown.submittedAt)}
                  {shown.updatedAt !== shown.submittedAt && ` · น้องแก้ล่าสุด ${when(shown.updatedAt)}`}
                </p>
              </div>
              <div className="adm-head__side"><Status status={shown.status} rank={shown.waitlistRank} /></div>
            </div>
          )}
          {applicant ? <Detail key={applicant.id} applicant={applicant} query={query} /> : <Skeleton label="กำลังโหลดคำตอบ" />}
        </>
      )}
    </>
  );
}

function Answer({ f, values }: { f: Field; values: Record<string, string> }) {
  const text = display(f, values[f.id]);
  const embed = f.type === "youtube" && text ? youtubeEmbed(text) : null;
  const long = f.type === "textarea" || f.type === "youtube" || /Code$/.test(f.id);
  return (
    <div className={long ? "adm-answer adm-answer--long" : "adm-answer"}>
      <dt>{f.label}</dt>
      <dd>
        {!text ? (
          <span className="adm-none">ไม่ได้ตอบ</span>
        ) : f.type === "youtube" && /^https?:\/\//.test(text) ? (
          <a href={text} target="_blank" rel="noopener noreferrer">{text}</a>
        ) : /Code$/.test(f.id) ? (
          <code>{text}</code>
        ) : (
          text
        )}
        {embed && <iframe src={embed} title="คลิปของผู้สมัคร" loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen />}
      </dd>
    </div>
  );
}

function Detail({ applicant, query }: { applicant: ApplicantRecord; query: string }) {
  const router = useRouter();
  const { role } = useViewer();
  // เก็บฉบับที่เห็นตอนกดแก้ ถ้ามีคนอื่นแก้ระหว่างนั้น ข้อมูลที่อัปเดตเบื้องหลังจะไม่ปนเข้ามา
  const [editing, setEditing] = useState<ApplicantRecord | null>(null);
  const [notice, setNotice] = useState("");
  const [deleting, setDeleting] = useState(false);
  const canEdit = canEditOrDeleteApplicant(role);

  const remove = async () => {
    if (!confirm(`ลบใบสมัคร ${applicant.id} ของ ${fullName(applicant)} ใช่ไหม ข้อมูลจะย้ายไปหน้าที่ลบแล้ว`)) return;
    setDeleting(true);
    setNotice("");
    try {
      await adminService.deleteApplicant(applicant.id);
      removedApplicant(applicant.id);
      router.push(`/admin/applicants${query}`);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "ลบใบสมัครไม่สำเร็จ");
      setDeleting(false);
    }
  };

  if (editing && canEdit)
    return (
      <AnswerEditor
        applicant={editing}
        onClose={() => setEditing(null)}
        onSaved={(saved) => {
          savedApplicant(saved);
          setEditing(null);
          setNotice("บันทึกคำตอบที่แก้แล้ว");
        }}
      />
    );

  return (
    <>
      {!!applicant.duplicates?.length && (
        <div className="adm-note adm-note--warn">
          <p>
            น่าจะเป็นคนเดียวกับ{" "}
            {applicant.duplicates.map((d, i) => (
              <span key={d.id}>{i > 0 && ", "}<Link href={`/admin/applicants/${d.id}`}>{d.id}</Link> ({d.reasons.join(", ")}ตรงกัน)</span>
            ))}
          </p>
        </div>
      )}

      <div className="adm-detail">
        <article className="adm-answers">
          <nav className="adm-jump" aria-label="ข้ามไปที่คำตอบ">
            {steps.map((s, i) => <a key={s.title} href={`#${anchor(i)}`}>{jump(i)}</a>)}
            <a className="adm-jump__score" href="#score">ให้คะแนน</a>
          </nav>
          {steps.map((s, i) => (
            <section key={s.title} id={anchor(i)}>
              <h2>{s.nav ?? s.title}</h2>
              {i === 0 && photoField && applicant.photoUrl && (
                <a className="adm-photo" href={applicant.photoUrl} target="_blank" rel="noopener noreferrer">
                  {/* eslint-disable-next-line @next/next/no-img-element -- รูปจาก Google Drive */}
                  <img src={applicant.photoUrl} alt="รูปถ่ายผู้สมัคร เปิดขนาดเต็ม" />
                </a>
              )}
              <dl>
                {s.fields.filter((f) => f.type !== "photo" && isVisible(f, applicant.values)).map((f) => <Answer key={f.id} f={f} values={applicant.values} />)}
              </dl>
            </section>
          ))}
          <section>
            <h2>ความยินยอม</h2>
            <dl>
              {consents.map((c) => (
                <div className="adm-answer" key={c.id}><dt>{c.short}</dt><dd>{applicant.consents[c.id] ? "ยินยอม" : "ไม่ยินยอม"}</dd></div>
              ))}
            </dl>
          </section>
        </article>

        <aside className="adm-panel" id="score" aria-label="ให้คะแนนและตัดสินผล">
          <Review applicant={applicant} canScore={canScoreApplicant(role)} />
          {canDecideStatus(role) && <Decision applicant={applicant} />}
          <AuditHistory id={applicant.id} />
          {canEdit && (
            <div className="adm-actions">
              <button className="btn btn--quiet btn--small" type="button" onClick={() => { setNotice(""); setEditing(applicant); }}>แก้คำตอบ</button>
              <button className="btn btn--quiet btn--small adm-danger" type="button" disabled={deleting} onClick={remove}>{deleting ? "กำลังลบ" : "ลบใบสมัคร"}</button>
            </div>
          )}
          {notice && <p className="adm-sub" role="status">{notice}</p>}
        </aside>
      </div>
    </>
  );
}

type Draft = { score: string; notes: string; base: { score: number | null; reviewerNotes: string } };

function Review({ applicant, canScore }: { applicant: ApplicantRecord; canScore: boolean }) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ bad: boolean; text: string } | null>(null);
  const saved = applicant.score === null ? "" : String(applicant.score);
  const score = draft?.score ?? saved;
  const notes = draft?.notes ?? applicant.reviewerNotes;

  const edit = (patch: Partial<Draft>) => {
    setNotice(null);
    setDraft((d) => ({ ...(d ?? { score: saved, notes: applicant.reviewerNotes, base: { score: applicant.score, reviewerNotes: applicant.reviewerNotes } }), ...patch }));
  };

  const save = async () => {
    if (!draft) return;
    const value = draft.score.trim() === "" ? null : Number(draft.score);
    if (value !== null && !(value >= 0 && value <= 100)) return setNotice({ bad: true, text: "คะแนนต้องอยู่ระหว่าง 0 ถึง 100" });
    setSaving(true);
    setNotice(null);
    try {
      savedApplicant(await adminService.updateApplicantReview(applicant.id, { score: value, reviewerNotes: draft.notes, base: draft.base }));
      setDraft(null);
      setNotice({ bad: false, text: "บันทึกคะแนนแล้ว" });
    } catch (e) {
      setNotice({ bad: true, text: e instanceof Error ? e.message : "บันทึกไม่สำเร็จ" });
    } finally {
      setSaving(false);
    }
  };

  if (!canScore)
    return (
      <section>
        <h2>คะแนน</h2>
        <p className="adm-score">{applicant.score ?? "ยังไม่ให้คะแนน"}</p>
        <p className="adm-pre">{applicant.reviewerNotes || <span className="adm-none">ยังไม่มีความเห็น</span>}</p>
      </section>
    );

  return (
    <section>
      <h2>คะแนน</h2>
      <fieldset disabled={saving}>
        <label className="adm-field" htmlFor="score-input">
          คะแนนรวม (0 ถึง 100)
          <input id="score-input" className="adm-input" type="number" inputMode="decimal" min={0} max={100} value={score} onChange={(e) => edit({ score: e.target.value })} />
        </label>
        <label className="adm-field" htmlFor="notes-input">
          ความเห็นถึงทีมคัดเลือก
          <textarea id="notes-input" className="adm-textarea" maxLength={5000} value={notes} onChange={(e) => edit({ notes: e.target.value })} />
        </label>
        <button className="btn btn--small" type="button" disabled={!draft} onClick={save}>{saving ? "กำลังบันทึก" : "บันทึกคะแนน"}</button>
      </fieldset>
      {notice ? <p className={notice.bad ? "adm-field-error" : "adm-sub"} role="status">{notice.text}</p> : draft && <p className="adm-sub">ยังไม่ได้บันทึก</p>}
    </section>
  );
}

const CHOICES: ApplicationStatus[] = ["pending", "reviewing", "accepted", "waitlist", "rejected"];
const FINAL: ApplicationStatus[] = ["accepted", "waitlist", "rejected"];

function Decision({ applicant }: { applicant: ApplicantRecord }) {
  const { data: settings } = useSettings();
  const [pick, setPick] = useState<ApplicationStatus | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ bad: boolean; text: string } | null>(null);
  const chosen = pick ?? applicant.status;
  const taking = !!settings && settings.open && !(settings.closeAt && settings.closeAt < today()) && !settings.announce;

  const save = async () => {
    if (chosen === applicant.status) return;
    if (applicant.confirmation && !confirm(`น้องตอบรับไว้แล้ว (${CONFIRMATION_LABELS[applicant.confirmation]}) เปลี่ยนผลแล้วคำตอบนี้จะถูกล้าง ทำต่อไหม`)) return;
    setSaving(true);
    setNotice(null);
    try {
      savedApplicant(await adminService.updateApplicantStatus(applicant.id, chosen));
      setPick(null);
      setNotice({ bad: false, text: `บันทึกเป็น "${STATUS_LABELS[chosen]}" แล้ว` });
    } catch (e) {
      setNotice({ bad: true, text: e instanceof Error ? e.message : "บันทึกผลไม่สำเร็จ" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section>
      <h2>ผลการคัดเลือก</h2>
      <fieldset disabled={saving}>
        <legend className="adm-hidden">เลือกผล</legend>
        <div className="adm-choices">
          {CHOICES.map((c) => (
            <label key={c}>
              <input type="radio" name={`status-${applicant.id}`} value={c} checked={chosen === c} disabled={taking && FINAL.includes(c)} onChange={() => { setPick(c); setNotice(null); }} />
              <Status status={c} />
            </label>
          ))}
        </div>
        {taking && <p className="adm-sub">ยังเปิดรับสมัครอยู่ <Link href="/admin/settings">ปิดรับ</Link>ก่อนจึงจะตัดสินผลได้</p>}
        <button className="btn btn--small" type="button" disabled={chosen === applicant.status} onClick={save}>{saving ? "กำลังบันทึก" : "บันทึกผล"}</button>
      </fieldset>
      {notice && <p className={notice.bad ? "adm-field-error" : "adm-sub"} role="status">{notice.text}</p>}
      {applicant.status === "waitlist" && <WaitlistRank key={applicant.waitlistRank} applicant={applicant} onSaved={savedApplicant} />}
      {applicant.status === "accepted" && (
        <p className="adm-sub">
          {CONFIRMATION_LABELS[applicant.confirmation ?? ""]}
          {applicant.confirmationAt && ` เมื่อ ${when(applicant.confirmationAt)}`}
          {applicant.confirmBy && ` ให้ยืนยันภายใน ${when(applicant.confirmBy)}`}
        </p>
      )}
    </section>
  );
}

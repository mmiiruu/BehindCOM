"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useEffect, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode, type CSSProperties } from "react";
import { toast } from "@/components/Feedback";
import { Notice } from "@/components/Notice";
import { CONSENT_TITLE, consents, isVisible, pdpa, problems, steps, terms } from "@/form";
import { ApplyError, getAnswers, getStatus, sendApplication, uploadFile } from "@/lib/applicant";
import type { ApplyRules } from "@/lib/apply";
import { dayText, stampText } from "@/lib/dates";
import { loadSession, loginUrl, takeNext } from "@/lib/session";
import { Blocks } from "./Blocks";
import { PdpaDialog, ReviewDialog, TermsDialog } from "./ApplyDialogs";
import { clearDraft, getDraft, serverDraft, setDraft, subscribe, unsent, type Draft } from "./draft";
import { FieldInput } from "./FieldInput";
import { readDocument, shrinkPhoto } from "./photo";

const SAVED_PHOTO = "ใช้รูปเดิมที่ส่งไว้";
const SAVED_FILE = "ไฟล์เดิมที่ส่งไว้";
const FILE_IDS = steps.flatMap((s) => s.fields).filter((f) => f.type === "file").map((f) => f.id);
const PERSONAL_IDS = steps.filter((s) => s.personal).flatMap((s) => s.fields.map((f) => f.id));
const PHOTO_ID = steps.flatMap((s) => s.fields).find((f) => f.type === "photo")?.id ?? "photo";
/** ลำดับจากบนลงล่าง ใช้หาช่องแรกที่ต้องแก้ */
const ORDER = [...steps.flatMap((s) => s.fields.map((f) => f.id)), ...consents.map((c) => c.id as string)];
const NAV = [...steps.map((s) => s.nav ?? s.title), CONSENT_TITLE];
const sectionId = (i: number) => `part-${i + 1}`;
const LAST = NAV.length - 1;
/** หน้าที่มีช่องนี้ ช่องยินยอมอยู่หน้าสุดท้าย */
const stepOf = (id: string) => {
  const i = steps.findIndex((s) => s.fields.some((f) => f.id === id));
  return i < 0 ? LAST : i;
};

/* หน้าปัจจุบันอยู่ใน #part-N ปุ่มย้อนกลับของเบราว์เซอร์และการรีเฟรชจึงอยู่หน้าเดิม */
const watchHash = (changed: () => void) => {
  addEventListener("hashchange", changed);
  return () => removeEventListener("hashchange", changed);
};
const stepInUrl = () => {
  const i = Number(/^#part-(\d+)$/.exec(location.hash)?.[1] ?? 1) - 1;
  return i >= 0 && i <= LAST ? i : 0;
};
const openStep = (i: number) => {
  location.hash = sectionId(i);
};

/** สถานะใบสมัครที่ถามจากเซิร์ฟเวอร์ rules ว่าง = ถามไม่ได้หรือทีมงานยังไม่เปิดระบบ */
type View = { phase: "loading" | "failed" | "ready"; rules?: ApplyRules; note?: "offline" | "not_ready" };
type Problems = Record<string, string>;

const clock = () => new Date().toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" });

export function RegisterFlow() {
  const router = useRouter();
  const draft = useSyncExternalStore(subscribe, getDraft, serverDraft);
  const { values, photo, consents: given, submitted } = draft;
  const [view, setView] = useState<View>({ phase: "loading" });
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [attempted, setAttempted] = useState(false);
  /** ปัญหาที่เซิร์ฟเวอร์แจ้ง หายเมื่อแก้ช่องนั้น */
  const [refused, setRefused] = useState<Problems>({});
  const [state, setState] = useState({ text: "", bad: false });
  const [sending, setSending] = useState(false);
  const current = useSyncExternalStore(watchHash, stepInUrl, () => 0);
  const [round, setRound] = useState(0);
  const [dialog, setDialog] = useState<"privacy" | "terms" | "review" | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const nav = useRef<HTMLElement>(null);
  /** หน้าที่เลื่อนไปให้แล้ว และช่องที่ต้องโฟกัสหลังเปลี่ยนหน้า */
  const shown = useRef(current);
  const target = useRef("");

  useEffect(() => {
    let live = true;
    open().then(
      (next) => live && next && setView(next),
      () => live && setView({ phase: "failed" }),
    );
    return () => {
      live = false;
    };

    /** คืนค่า undefined เมื่อกำลังพาไปหน้าอื่น */
    async function open(): Promise<View | undefined> {
      // หลังล็อกอิน Google เซิร์ฟเวอร์พากลับมาที่หน้านี้ ผลอยู่ใน ?login= อ่านแล้วลบออกจากที่อยู่
      const result = new URLSearchParams(location.search).get("login") ?? "";
      if (result) history.replaceState(null, "", "/register");
      const next = takeNext();
      const { user } = await loadSession();
      const go = (to: string) => void router.replace(to);
      if (!live) return;
      if (!user) return go(loginUrl((result && next) || "/register", result));
      if (next && next !== "/register") return go(next);

      // เปลี่ยนบัญชี ไม่เอาคำตอบของบัญชีเดิมมาให้เห็น
      if (getDraft().email && getDraft().email !== user.email) clearDraft();
      setDraft({ email: user.email });

      let status;
      try {
        status = await getStatus();
      } catch (e) {
        if (!live) return;
        if (e instanceof ApplyError && e.status === 401) return go(loginUrl("/register", "expired"));
        // เคยส่งแล้วแต่โหลดไม่ได้ ห้ามเปิดฟอร์มว่างให้กรอกทับ
        if (getDraft().submitted && !unsent(getDraft())) throw e;
        return { phase: "ready", note: "offline" };
      }
      if (!live) return;
      if (!status.ready) return { phase: "ready", note: "not_ready" };
      const { open, closeAt, canEdit, result: outcome = null } = status;
      const rules: ApplyRules = { open, closeAt, canEdit, result: outcome };
      const now = getDraft();
      if (!status.submitted) {
        // ทีมงานลบใบเดิมออกจากชีต คำตอบที่แก้ค้างไว้ยังส่งใหม่ได้
        if (now.submitted) setDraft({ submitted: undefined, savedPhoto: false, savedDocs: [] });
        return { phase: "ready", rules };
      }
      const latest = { id: status.id, at: status.at };
      if (!canEdit) {
        setDraft({ submitted: latest });
        return { phase: "ready", rules };
      }
      // กำลังแก้ใบเดิมค้างอยู่ในแท็บนี้ คงคำตอบไว้ ถ้ามีฉบับใหม่กว่าเซิร์ฟเวอร์จะเตือนตอนส่ง
      if (unsent(now) && PERSONAL_IDS.some((id) => now.values[id])) return { phase: "ready", rules };
      try {
        const saved = await getAnswers();
        if (!live) return;
        const d = getDraft();
        // เปิดแท็บใหม่ระหว่างแก้: คำตอบโจทย์ยังอยู่ แต่ข้อมูลส่วนตัวหายไปกับแท็บเก่า ดึงจากฉบับที่ส่งแล้วมาเติม
        const typed = unsent(d) ? Object.fromEntries(Object.entries(d.values).filter(([, v]) => v)) : {};
        setDraft({
          submitted: { id: saved.id, at: saved.at },
          savedPhoto: saved.hasPhoto,
          savedDocs: saved.files,
          values: { ...saved.values, ...typed },
          consents: { ...saved.consents, ...(unsent(d) && d.consents) },
        });
        return { phase: "ready", rules };
      } catch (e) {
        if (!live) return;
        if (e instanceof ApplyError && e.status === 401) return go(loginUrl("/register", "expired"));
        if (e instanceof ApplyError && (e.code === "closed" || e.code === "locked")) {
          setDraft({ submitted: latest });
          return { phase: "ready", rules: { ...rules, canEdit: false } };
        }
        throw e;
      }
    }
  }, [router, round]);

  const { phase, rules, note } = view;
  const locked = !!submitted && rules?.canEdit === false;
  const closed = !submitted && rules?.open === false;
  const showForm = phase === "ready" && !locked;

  const photoName = photo?.name ?? (draft.savedPhoto ? SAVED_PHOTO : undefined);
  const answers = { ...values, ...Object.fromEntries(FILE_IDS.map((id) => [id, draft.docs?.[id]?.name ?? (draft.savedDocs?.includes(id) ? SAVED_FILE : "")])) };
  const found: Problems = Object.assign({}, ...steps.map((s) => problems(s, answers, photoName)));
  for (const c of consents) if (!c.optional && !given[c.id]) found[c.id] = "ต้องยินยอมข้อนี้ก่อนส่ง";
  const errorOf = (id: string) => refused[id] ?? (attempted || touched[id] ? found[id] : undefined) ?? "";

  const required = [
    ...steps.flatMap((s) => s.fields.filter((f) => !f.optional && isVisible(f, values)).map((f) => f.id)),
    ...consents.filter((c) => !c.optional).map((c) => c.id as string),
  ];
  const doneCount = required.filter((id) => !found[id]).length;
  const left = [...steps.map((s) => s.fields.map((f) => f.id)), consents.map((c) => c.id as string)].map((ids) => ids.filter((id) => found[id] || refused[id]).length);

  /** พาไปช่องที่ต้องแก้ ถ้าไม่ได้ระบุช่องก็ไปหัวข้อของหน้า */
  const reveal = () => {
    const id = target.current;
    target.current = "";
    const strip = nav.current;
    const link = strip?.querySelector<HTMLElement>('[aria-current="step"]');
    if (strip && link) strip.scrollLeft = link.offsetLeft - (strip.clientWidth - link.offsetWidth) / 2;
    const el = id && form.current?.querySelector<HTMLElement>(`[id="${id}"]`);
    if (!el) {
      form.current?.closest(".register")?.scrollIntoView({ block: "start", behavior: "instant" });
      form.current?.querySelector<HTMLElement>(".form-section:not([hidden]) h2")?.focus({ preventScroll: true });
      return;
    }
    const input = el.matches("fieldset") ? el.querySelector<HTMLElement>("input, select") : el;
    (el.closest(".field") ?? el).scrollIntoView({ block: "center" });
    setTimeout(() => input?.focus({ preventScroll: true }), 350);
  };

  useEffect(() => {
    if (shown.current === current) return;
    shown.current = current;
    reveal();
  }, [current]);

  /** เปลี่ยนหน้าได้เสมอ ไม่ต้องกรอกให้ครบก่อน ตรวจความครบถ้วนตอนกดส่งเท่านั้น */
  const go = (step: number, field = "") => {
    target.current = field;
    if (step === current) reveal();
    else openStep(step);
  };

  useEffect(() => {
    if (!sending) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [sending]);

  const say = (text: string, bad = false) => {
    setState({ text, bad });
    if (bad) toast(text, "danger");
  };

  const edit = (id: string, patch: Partial<Draft>) => {
    const stored = setDraft({ ...patch, edited: true });
    if (refused[id]) setRefused((r) => Object.fromEntries(Object.entries(r).filter(([k]) => k !== id)));
    if (!stored) setState({ text: "เบราว์เซอร์นี้เก็บร่างไม่ได้ อย่าปิดหรือรีเฟรชหน้านี้ก่อนส่ง", bad: true });
    else if (submitted) setState({ text: "มีการแก้ไข · กด “บันทึกการแก้ไข” เพื่อส่งใบสมัครฉบับใหม่", bad: false });
    else setState({ text: `บันทึกร่างในเครื่องนี้แล้ว ${clock()} น.`, bad: false });
  };
  const touch = (id: string) => touched[id] || setTouched((t) => ({ ...t, [id]: true }));

  const accept = (id: "privacy" | "terms") => {
    touch(id);
    edit(id, { consents: { ...getDraft().consents, [id]: true } });
  };

  const saveDraft = () => {
    if (setDraft({})) toast("บันทึกร่างไว้ในเครื่องนี้แล้ว", "success");
    else say("เบราว์เซอร์นี้เก็บร่างไม่ได้ อย่าปิดหรือรีเฟรชหน้านี้ก่อนส่ง", true);
  };

  const show = (id: string) => go(stepOf(id), id);
  const refuse = (id: string, message: string) => {
    setRefused({ [id]: message });
    say(message, true);
    show(id);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (sending || closed) return;
    setAttempted(true);
    const bad = ORDER.filter((id) => found[id]);
    if (bad.length) {
      toast(`ยังกรอกไม่ครบหรือไม่ถูกต้อง ${bad.length} ข้อ`, "danger");
      return show(bad[0]);
    }
    setDialog("review");
  };

  const send = async () => {
    setSending(true);
    setRefused({});
    setState({ text: "กำลังส่งใบสมัคร…", bad: false });
    try {
      let image = "";
      if (photo) {
        try {
          image = await shrinkPhoto(photo.url);
        } catch {
          return refuse(PHOTO_ID, "เปิดรูปนี้ไม่ได้ ลองเลือกรูปอื่น หรือแคปหน้าจอรูปนั้นแล้วเลือกใหม่");
        }
      }
      const files: Record<string, Awaited<ReturnType<typeof uploadFile>> | { keep: true }> = {};
      for (const id of FILE_IDS) {
        const file = draft.docs?.[id];
        if (!file) {
          if (draft.savedDocs?.includes(id)) files[id] = { keep: true };
          continue;
        }
        let data;
        try {
          data = await readDocument(file);
        } catch {
          return refuse(id, "เปิดไฟล์นี้ไม่ได้ ลองเลือกไฟล์อีกครั้ง");
        }
        files[id] = await uploadFile(data);
      }
      const sent = await sendApplication({ files, values, consents: given, photo: image, keepPhoto: !image && !!draft.savedPhoto, base: submitted?.at ?? "" });
      // อยู่ในชีตแล้ว ไม่ต้องเก็บคำตอบไว้ในเครื่อง
      clearDraft();
      setDraft({ email: draft.email, submitted: { id: sent.id, at: sent.at } });
      setView({ phase: "loading" });
      setAttempted(false);
      setTouched({});
      setState({ text: "", bad: false });
      router.push("/profile?submitted=1");
    } catch (e) {
      if (!(e instanceof ApplyError)) throw e;
      await explain(e);
    } finally {
      setSending(false);
    }
  };

  const explain = async ({ status, code, body }: ApplyError) => {
    if (status === 401) return router.replace(loginUrl("/register", "expired"));
    if (status === 422 && body.field && body.message) return refuse(body.field, body.message);
    if (code === "photo_missing") {
      setDraft({ savedPhoto: false });
      return refuse(PHOTO_ID, "ไม่พบรูปเดิม เลือกรูปอีกครั้ง");
    }
    if (code === "file_missing") {
      setDraft({ savedDocs: [] });
      return refuse(FILE_IDS[0], "ไม่พบไฟล์เดิม เลือกไฟล์อีกครั้ง");
    }
    if (code === "file_bad") return refuse(FILE_IDS[0], "ไฟล์นี้ใช้ไม่ได้ เลือกไฟล์ PDF, JPG หรือ PNG ขนาดไม่เกิน 10 MB");
    if (status === 413) return say("ไฟล์ที่แนบใหญ่เกินไป เลือกไฟล์ที่เล็กลงแล้วส่งอีกครั้ง คำตอบยังอยู่ครบ", true);
    if (code === "stale") {
      const now = await getStatus().catch(() => null);
      if (now?.submitted) setDraft({ submitted: { id: now.id, at: now.at } });
      return say("ใบสมัครของบัญชีนี้มีฉบับที่ใหม่กว่า อาจส่งจากเครื่องอื่นหรือทีมงานช่วยแก้ให้ ถ้าจะใช้คำตอบในหน้านี้แทน กดส่งอีกครั้ง", true);
    }
    const lock = (open: boolean) => setView((v) => ({ phase: "ready", rules: { closeAt: "", result: null, ...v.rules, open, canEdit: false } }));
    if (status === 403 && code === "closed") {
      lock(false);
      return say("ปิดรับสมัครแล้ว ส่งหรือแก้ใบสมัครไม่ได้", true);
    }
    if (status === 409) {
      lock(true);
      return say("ประกาศผลของใบสมัครนี้แล้ว จึงแก้ไขไม่ได้", true);
    }
    if (status === 503) return say("ตอนนี้ยังไม่เปิดรับใบสมัคร คำตอบยังอยู่ครบ", true);
    if (code === "offline") return say("ส่งไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วกดส่งอีกครั้ง คำตอบยังอยู่ครบ", true);
    say("ส่งไม่สำเร็จ ลองกดส่งอีกครั้ง คำตอบยังอยู่ครบ", true);
  };

  const retry = () => {
    setView({ phase: "loading" });
    setRound((n) => n + 1);
  };

  return (
    <>
      {phase === "ready" && <StatusNotice {...{ locked, closed, rules, note, submitted, retry }} />}

      {phase === "loading" && <div className="loading" role="status">กำลังโหลดใบสมัคร…</div>}
      {phase === "failed" && (
        <Notice tone="danger" role="alert">
          <strong>โหลดใบสมัครไม่สำเร็จ</strong> ใบสมัครที่ส่งไว้ยังอยู่ครบ ตรวจอินเทอร์เน็ตแล้วลองอีกครั้ง
          <br /><button className="button button--small" type="button" onClick={retry}>ลองอีกครั้ง</button>
        </Notice>
      )}

      {showForm && (
        <div className="register">
          <aside className="register__nav" aria-label="ส่วนของใบสมัคร">
            <div className="progress" aria-hidden="true"><span style={{ "--p": `${Math.round((doneCount / required.length) * 100)}%` } as CSSProperties} /></div>
            <p className="progress-text">หน้า {current + 1} จาก {NAV.length} · กรอกแล้ว {doneCount} จาก {required.length} ข้อที่จำเป็น</p>
            <nav className="steps-nav" ref={nav} aria-label="ไปยังส่วนต่างๆ">
              {NAV.map((title, i) => (
                <a
                  key={title}
                  href={`#${sectionId(i)}`}
                  aria-current={i === current ? "step" : undefined}
                  className={[!left[i] && "is-done", attempted && left[i] && "has-error", i === current && "is-current"].filter(Boolean).join(" ")}
                >
                  <span className="n">{i + 1}</span>
                  <span>{title}{!left[i] && <span className="sr-only"> กรอกครบแล้ว</span>}</span>
                </a>
              ))}
            </nav>
          </aside>

          <form className="register__form" ref={form} noValidate onSubmit={submit}>
            <fieldset disabled={sending}>
              {steps.map((s, i) => (
                <Section key={s.title} index={i} hidden={i !== current} title={s.title} intro={s.intro}>
                  {s.blocks && <Blocks blocks={s.blocks} />}
                  {draft.savedPhoto && !photo && s.fields.some((f) => f.type === "photo") && (
                    <Notice>มีรูปเดิมที่ส่งไว้แล้ว ถ้าไม่เปลี่ยนรูป ไม่ต้องเลือกใหม่</Notice>
                  )}
                  <div className="form-grid">
                    {s.fields.filter((f) => isVisible(f, values)).map((f) => (
                      <Fragment key={f.id}>
                        {f.heading && <h3 className="form-grid__title">{f.heading}</h3>}
                        <FieldInput
                          field={f}
                          value={answers[f.id] ?? ""}
                          error={errorOf(f.id)}
                          photo={photo}
                          onChange={(v) => edit(f.id, { values: { ...getDraft().values, [f.id]: v } })}
                          onPhoto={(p) => edit(f.id, { photo: p })}
                          onFile={(file) => {
                            const d = getDraft();
                            const docs = Object.fromEntries(Object.entries(d.docs ?? {}).filter(([id]) => id !== f.id));
                            if (file) edit(f.id, { docs: { ...docs, [f.id]: file } });
                            else edit(f.id, { docs, savedDocs: d.savedDocs?.filter((id) => id !== f.id) });
                          }}
                          onBlur={() => touch(f.id)}
                        />
                      </Fragment>
                    ))}
                  </div>
                </Section>
              ))}

              <Section index={LAST} hidden={current !== LAST} title={CONSENT_TITLE} intro="อ่านรายละเอียดการใช้ข้อมูลและข้อตกลงการใช้งาน แล้วยืนยันให้ครบก่อนส่งใบสมัคร">
                <div className="form-grid">
                  {consents.map((c) => (
                    <div key={c.id} className={`field field--l${errorOf(c.id) ? " has-error" : ""}`}>
                      <label className="consent">
                        <input
                          type="checkbox"
                          id={c.id}
                          checked={!!given[c.id]}
                          aria-invalid={!!errorOf(c.id)}
                          aria-required={!c.optional}
                          aria-describedby={`${c.id}-error`}
                          onChange={(e) => {
                            touch(c.id);
                            edit(c.id, { consents: { ...getDraft().consents, [c.id]: e.target.checked } });
                          }}
                        />
                        <span>{c.text}{c.optional ? <span className="optional"> (ไม่บังคับ)</span> : <span className="req" aria-hidden="true">*</span>}</span>
                      </label>
                      {(c.id === "privacy" || c.id === "terms") && (
                        <button className="pdpa-open" type="button" aria-haspopup="dialog" onClick={() => setDialog(c.id as "privacy" | "terms")}>
                          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5h8l4 4v13H6zM14 3.5v4h4M9 12h6M9 15.5h6" /></svg>
                          อ่าน{c.id === "terms" ? terms.title : pdpa.title}
                        </button>
                      )}
                      <p className="field__error" id={`${c.id}-error`}>{errorOf(c.id)}</p>
                    </div>
                  ))}
                </div>
              </Section>
            </fieldset>

            <div className="form-actions">
              <p className={`save-state${state.bad ? " is-error" : ""}`} aria-live="polite">{state.text}</p>
              {!submitted && <button className="button button--quiet" type="button" disabled={sending} onClick={saveDraft}>บันทึกร่าง</button>}
              {current > 0 && <button className="button" type="button" disabled={sending} onClick={() => go(current - 1)}>ก่อนหน้า</button>}
              {/* ใบที่ส่งแล้วบันทึกการแก้ไขได้จากทุกหน้า */}
              {(submitted || current === LAST) && (
                <button key="send" className={`button${current === LAST ? " button--primary" : ""}`} type="submit" disabled={sending || closed} aria-busy={sending}>
                  {sending ? "กำลังส่ง…" : submitted ? "บันทึกการแก้ไข" : "ตรวจสอบและส่งใบสมัคร"}
                </button>
              )}
              {current < LAST && <button key="next" className="button button--primary" type="button" disabled={sending} onClick={() => go(current + 1)}>ถัดไป</button>}
            </div>
          </form>
          <p className="register__keep">คำตอบโจทย์เก็บไว้ในเครื่องนี้ กลับมาทำต่อได้ แต่ข้อมูลส่วนตัวจะหายเมื่อปิดแท็บ ถ้าใช้เครื่องร่วมกับคนอื่น อย่าลืมออกจากระบบ</p>
        </div>
      )}

      {dialog === "privacy" && <PdpaDialog onClose={() => setDialog(null)} onAccept={() => accept("privacy")} />}
      {dialog === "terms" && <TermsDialog onClose={() => setDialog(null)} onAccept={() => accept("terms")} />}
      {dialog === "review" && (
        <ReviewDialog
          email={draft.email}
          values={answers}
          photoName={photoName}
          editing={!!submitted}
          onClose={() => setDialog(null)}
          onEdit={(i) => go(i)}
          onConfirm={() => void send()}
        />
      )}
    </>
  );
}

function Section({ index, hidden, title, intro, children }: { index: number; hidden: boolean; title: string; intro: string; children: ReactNode }) {
  const id = sectionId(index);
  return (
    <section className="card form-section" id={id} hidden={hidden} aria-labelledby={`${id}-title`}>
      <div className="form-section__head">
        <h2 id={`${id}-title`} tabIndex={-1}>{title}</h2>
      </div>
      <p className="form-section__intro">{intro}</p>
      {children}
    </section>
  );
}

type NoticeProps = Pick<View, "rules" | "note"> & { locked: boolean; closed: boolean; submitted: Draft["submitted"]; retry: () => void };

function StatusNotice({ locked, closed, rules, note, submitted, retry }: NoticeProps) {
  const profile = <Link href="/profile">{rules?.result ? "ดูผลที่หน้าโปรไฟล์" : "ดูสถานะที่หน้าโปรไฟล์"}</Link>;
  if (locked && rules?.result) return <Notice><strong>ประกาศผลการคัดเลือกแล้ว</strong> ใบสมัครนี้แก้ไขไม่ได้อีก {profile}</Notice>;
  if (locked && !rules?.open) return <Notice tone="warn"><strong>ปิดรับสมัครแล้ว</strong> ใบสมัครของน้องส่งเรียบร้อย รอประกาศผลได้เลย {profile}</Notice>;
  if (locked) return <Notice><strong>ใบสมัครนี้แก้ไขไม่ได้แล้ว</strong> ถ้ามีข้อมูลผิดให้ติดต่อทีมงานค่าย {profile}</Notice>;
  if (closed) return <Notice tone="warn" role="status"><strong>ตอนนี้ปิดรับสมัครอยู่</strong> อ่านโจทย์และกรอกร่างได้ แต่ยังส่งใบสมัครไม่ได้</Notice>;
  if (submitted)
    return (
      <Notice tone="success">
        <strong>ส่งใบสมัครแล้ว</strong> เมื่อ {stampText(submitted.at)} · ยังแก้ไขได้{rules?.closeAt ? `ถึง ${dayText(rules.closeAt)}` : "จนกว่าจะปิดรับสมัคร"} แก้แล้วกด “บันทึกการแก้ไข”
      </Notice>
    );
  if (note === "not_ready") return <Notice tone="warn"><strong>ขณะนี้ยังไม่เปิดรับใบสมัคร</strong> สามารถอ่านโจทย์และบันทึกแบบร่างล่วงหน้าได้</Notice>;
  if (note === "offline")
    return (
      <Notice tone="warn" role="alert">
        <strong>ตรวจสถานะใบสมัครไม่สำเร็จ</strong> กรอกต่อได้ แต่ถ้าเคยส่งใบสมัครแล้ว ให้ลองโหลดใหม่ก่อน
        <br /><button className="button button--small" type="button" onClick={retry}>ลองอีกครั้ง</button>
      </Notice>
    );
  return null;
}

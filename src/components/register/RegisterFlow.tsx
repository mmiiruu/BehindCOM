"use client";

import Link from "next/link";
import { Fragment, useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { Scene } from "@/components/Scene";
import { camp } from "@/content";
import { consents, display, isVisible, MONTHS, privacyDetail, problems, REVIEW_TITLE, steps, validate } from "@/form";
import { clearDraft, getDraft, serverDraft, setDraft, subscribe } from "./draft";
import { Blocks } from "./Blocks";
import { FieldInput } from "./FieldInput";
import { shrinkPhoto } from "./photo";

const TITLES = [...steps.map((s) => s.title), REVIEW_TITLE];
const NAV = [...steps.map((s) => s.nav ?? s.title), REVIEW_TITLE];
const LAST = TITLES.length - 1;
/** บัญชีตัวอย่าง ใช้เมื่อเว็บยังไม่ได้ตั้งค่า Google */
const SAMPLE = "sample@example.com";

type Auth = { mode: "google" | "sample"; user: { email: string; name: string } | null };
let auth: Promise<Auth> | undefined;
/** ถามเซิร์ฟเวอร์ครั้งเดียวต่อการโหลดหน้า ถ้าถามไม่ได้ให้ถือว่ายังไม่ได้ล็อกอิน */
const loadAuth = () =>
  (auth ??= fetch("/api/auth/me", { cache: "no-store" })
    .then((r) => (r.ok ? (r.json() as Promise<Auth>) : Promise.reject()))
    .catch(() => ({ mode: "google", user: null }) as Auth));

/** "2026-12-22 17:30:12" เป็น "22 ธันวาคม 2569 เวลา 17:30 น." */
const when = (at: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}:\d{2})/.exec(at);
  return m ? `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${Number(m[1]) + 543} เวลา ${m[4]} น.` : at;
};

const NOTES: Record<string, string> = {
  cancelled: "ยกเลิกการเข้าสู่ระบบแล้ว กดปุ่มอีกครั้งเมื่อพร้อม",
  failed: "เข้าสู่ระบบไม่สำเร็จ ลองอีกครั้ง ถ้ายังไม่ได้ ลองเปิดใน Chrome หรือ Safari",
  unavailable: "ตอนนี้ยังเข้าสู่ระบบด้วย Google ไม่ได้ ลองใหม่ภายหลัง",
  expired: "หมดเวลาเข้าสู่ระบบ เข้าสู่ระบบด้วยบัญชีเดิมแล้วกดส่งอีกครั้ง คำตอบยังอยู่ครบ",
};

const noop = () => () => {};
const embeddedApp = () => {
  const ua = navigator.userAgent;
  return /\bLine\//i.test(ua) ? "LINE" : /Instagram/i.test(ua) ? "Instagram" : /FBAN|FBAV/i.test(ua) ? "Facebook" : "";
};

const focusField = (el: HTMLElement) => (el.matches("fieldset") ? el.querySelector<HTMLElement>("input, select") : el)?.focus();

export function RegisterFlow() {
  const draft = useSyncExternalStore(subscribe, getDraft, serverDraft);
  const app = useSyncExternalStore(noop, embeddedApp, () => "");
  const { signedIn, step, values, photo, done } = draft;
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [summary, setSummary] = useState("");
  const [mode, setMode] = useState<Auth["mode"]>();
  const [leaving, setLeaving] = useState(false);
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  /** ช่องที่ต้องโฟกัสหลังเปลี่ยนหน้า ถ้าไม่มีให้โฟกัสหัวข้อ */
  const target = useRef("");
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    // ผลจากหน้า Google ส่งกลับมาทาง ?login= อ่านแล้วลบออกจากที่อยู่
    const params = new URLSearchParams(location.search);
    const result = params.get("login");
    if (result) {
      params.delete("login");
      history.replaceState(null, "", `/register${params.size ? `?${params}` : ""}`);
    }
    let live = true;
    loadAuth().then(({ mode, user }) => {
      if (!live) return;
      setMode(mode);
      if (mode === "sample") return;
      const d = getDraft();
      if (user) {
        moved.current = !d.signedIn;
        // เปลี่ยนบัญชี ไม่เอาคำตอบของบัญชีเดิมมาให้เห็น
        if (d.email && d.email !== user.email) clearDraft();
        setDraft({ signedIn: true, email: user.email });
        // เคยส่งแล้ว เปิดมาใหม่ให้เห็นเลขที่ใบสมัคร
        fetch("/api/apply", { cache: "no-store" })
          .then((r) => (r.ok ? r.json() : null))
          .then((s) => {
            if (!live || !s?.submitted) return;
            const now = getDraft();
            const fresh = !Object.values(now.values).some(Boolean);
            setDraft({ submitted: { id: s.id, at: s.at }, ...(fresh && { done: true }) });
          })
          .catch(() => {});
      } else {
        if (d.signedIn) setDraft({ signedIn: false });
        if (result && NOTES[result]) setNote(NOTES[result]);
      }
    });
    // กดย้อนกลับจากหน้า Google แล้วเบราว์เซอร์คืนหน้าเดิมมา ปุ่มต้องกดได้อีก
    const shown = (e: PageTransitionEvent) => e.persisted && setLeaving(false);
    addEventListener("pageshow", shown);
    return () => {
      live = false;
      removeEventListener("pageshow", shown);
    };
  }, []);

  const view = !signedIn ? "login" : done ? "done" : "form";
  const left = steps.map((s) => Object.keys(problems(s, values, photo?.name)).length);
  const leftTotal = left.reduce((a, b) => a + b, 0);
  const incomplete = left.findIndex((n) => n > 0);
  const filled = left.filter((n) => !n).length;
  // ยิ่งทำครบหลายหน้า ภาพด้านซ้ายยิ่งสมบูรณ์
  const progress = view === "login" ? 0 : view === "done" ? 1 : filled / (steps.length + 1);

  useEffect(() => {
    // ปุ่มย้อนกลับของเบราว์เซอร์พาไปขั้นก่อนหน้า ไม่ใช่ออกจากฟอร์ม
    const back = () => {
      const n = Number(new URLSearchParams(location.search).get("step") ?? 1) - 1;
      const d = getDraft();
      if (location.pathname !== "/register" || !d.signedIn) return;
      moved.current = true;
      setErrors({});
      setSummary("");
      setMenu(false);
      setDraft({ step: Math.min(Math.max(n, 0), LAST), done: false });
    };
    addEventListener("popstate", back);
    return () => removeEventListener("popstate", back);
  }, []);

  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    scrollTo({ top: 0, behavior: "instant" });
    const el = target.current && document.getElementById(target.current);
    target.current = "";
    if (el) focusField(el);
    else heading.current?.focus({ preventScroll: true });
  }, [view, step]);

  /** ไปหน้าไหนก็ได้โดยไม่ต้องกรอกให้ครบ ตรวจครบทุกช่องตอนส่ง */
  const goTo = (n: number, found: Record<string, string> = {}) => {
    moved.current = true;
    target.current = Object.keys(found)[0] ?? "";
    setErrors(found);
    setSummary("");
    setMenu(false);
    setDraft({ step: n, done: false });
    history.pushState(null, "", `?step=${n + 1}`);
  };

  /** ไปหน้าที่ยังไม่ครบ พร้อมชี้ช่องที่ต้องแก้ */
  const fix = (n: number) => goTo(n, problems(steps[n], values, photo?.name));

  const signIn = async () => {
    setNote("");
    const { mode } = await loadAuth();
    if (mode === "sample") {
      moved.current = true;
      setDraft({ signedIn: true, email: SAMPLE });
      return;
    }
    setLeaving(true);
    // เป็น route ของเซิร์ฟเวอร์ ไม่ใช่หน้าเว็บ จึงต้องโหลดใหม่ทั้งหน้า router.push ใช้ไม่ได้
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    location.assign("/api/auth/google");
  };
  const signOut = async () => {
    if (Object.values(values).some(Boolean) && !confirm("ออกจากระบบแล้วข้อมูลที่กรอกไว้จะหายไป ออกเลยไหม")) return;
    if (mode === "google") await fetch("/api/auth/signout", { method: "POST" }).catch(() => {});
    moved.current = true;
    clearDraft();
    history.replaceState(null, "", "/register");
  };

  const check = (id: string, next = values, nextPhoto = photo) => {
    const f = steps[step].fields.find((x) => x.id === id)!;
    setErrors((e) => ({ ...e, [id]: validate(f, next, nextPhoto?.name) }));
  };
  const change = (id: string, value: string) => {
    const next = { ...values, [id]: value };
    setDraft({ values: next });
    if (errors[id]) check(id, next);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (step < LAST) return goTo(step + 1);
    if (incomplete >= 0) return fix(incomplete);
    const found: Record<string, string> = {};
    for (const c of consents) if (!c.optional && !draft.consents[c.id]) found[c.id] = "ต้องยินยอมข้อนี้ก่อนส่ง";
    const bad = Object.keys(found);
    setErrors(found);
    if (bad.length) {
      setSummary("ติ๊กข้อที่จำเป็นให้ครบก่อนส่ง");
      document.getElementById(bad[0])?.focus();
      return;
    }
    if (mode !== "google") {
      // โหมดตัวอย่าง ไม่ส่งข้อมูล แค่แสดงหน้าถัดไป
      moved.current = true;
      setSummary("");
      setDraft({ done: true });
      return;
    }
    send();
  };

  const send = async () => {
    if (sending) return;
    setSending(true);
    setSummary("กำลังส่งใบสมัคร");
    const photoStep = steps.findIndex((s) => s.fields.some((f) => f.type === "photo"));
    const photoId = steps[photoStep]?.fields.find((f) => f.type === "photo")?.id ?? "photo";
    try {
      let image = "";
      if (photo) {
        try {
          image = await shrinkPhoto(photo.url);
        } catch {
          goTo(photoStep, { [photoId]: "เปิดรูปนี้ไม่ได้ ลองเลือกรูปอื่น หรือแคปหน้าจอรูปนั้นแล้วเลือกใหม่" });
          return;
        }
      }
      const res = await fetch("/api/apply", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ values, consents: draft.consents, photo: image }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok) {
        moved.current = true;
        setSummary("");
        setDraft({ done: true, submitted: { id: body.id, at: body.at } });
      } else if (res.status === 401) {
        moved.current = true;
        setNote(NOTES.expired);
        setDraft({ signedIn: false });
      } else if (res.status === 422 && body.field) {
        const at = steps.findIndex((s) => s.fields.some((f) => f.id === body.field));
        if (at >= 0) goTo(at, { [body.field]: body.message });
        else setErrors({ [body.field]: body.message });
        setSummary(body.message);
      } else if (res.status === 503) {
        setSummary("ตอนนี้ยังไม่เปิดรับใบสมัคร คำตอบยังอยู่ครบ");
      } else {
        setSummary("ส่งไม่สำเร็จ ลองกดส่งอีกครั้ง คำตอบยังอยู่ครบ");
      }
    } catch {
      setSummary("ส่งไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วกดส่งอีกครั้ง คำตอบยังอยู่ครบ");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className={`reg reg--${view}`} data-menu={menu}>
      <aside className="side">
        <div className="side__in">
          <Link className="wordmark" href="/">{camp.name}</Link>
          {view === "form" && (
            <>
              <button className="side__now" type="button" aria-expanded={menu} aria-controls="steps" onClick={() => setMenu(!menu)}>
                <span>{NAV[step]}</span>
                <span>{menu ? "ปิดเมนู" : `หน้า ${step + 1}/${TITLES.length}`}</span>
              </button>
              <ol className="steps" id="steps" aria-label="หน้าในใบสมัคร กดข้ามไปหน้าไหนก่อนก็ได้">
                {NAV.map((title, i) => (
                  <li key={title} data-state={i === step ? "now" : left[i] === 0 ? "filled" : undefined}>
                    <button type="button" aria-current={i === step ? "step" : undefined} onClick={() => (i === step ? setMenu(false) : goTo(i))}>
                      {title}
                      {left[i] === 0 && <svg viewBox="0 0 20 20" role="img" aria-label="กรอกครบแล้ว"><path d="M4 10.5l4 4 8-9" /></svg>}
                    </button>
                  </li>
                ))}
              </ol>
              <div className="bar" aria-hidden="true"><span style={{ transform: `scaleX(${filled / steps.length})` }} /></div>
            </>
          )}
          <div className="side__stage"><Scene place="side" progress={progress} /></div>
        </div>
      </aside>

      <main className="pane">
        {view === "login" && (
          <div className="panel">
            <h1 ref={heading} tabIndex={-1}>เริ่มสมัครเข้าค่าย</h1>
            <p className="lead">เข้าสู่ระบบก่อน เพื่อให้รู้ว่าใบสมัครเป็นของน้องจริง แล้วกลับมาดูผลด้วยบัญชีเดียวกันได้</p>
            {app && (
              <p className="notice" role="status">
                น้องกำลังเปิดเว็บใน {app} ซึ่ง Google ไม่ให้เข้าสู่ระบบ {app === "LINE" ? (
                  // LINE อ่านพารามิเตอร์นี้แล้วเปิดเบราว์เซอร์ของเครื่องให้
                  <a href="?openExternalBrowser=1">เปิดในเบราว์เซอร์</a>
                ) : (
                  "กดเมนูของแอปแล้วเลือกเปิดใน Chrome หรือ Safari ก่อน"
                )}
              </p>
            )}
            {note && <p className="notice" role="alert">{note}</p>}
            <button className="google" type="button" onClick={signIn} disabled={leaving} aria-busy={leaving}>
              <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
              </svg>
              {leaving ? "กำลังไปหน้า Google" : "เข้าสู่ระบบด้วย Google"}
            </button>
            <p className="small">
              {mode === "sample"
                ? "เวอร์ชันตัวอย่าง ยังไม่ได้เชื่อมกับ Google กดแล้วจะเข้าด้วยบัญชีสมมติ"
                : "เราได้แค่ชื่อกับอีเมลของบัญชีนี้ ไม่เห็นรหัสผ่านและไม่เข้าถึงอย่างอื่นในบัญชี"}
            </p>
            <div className="prep">
              <h2>เตรียมไว้ก่อนเริ่ม</h2>
              <ul>
                <li>ชื่อและเบอร์โทรผู้ปกครอง</li>
                <li>เวลาทำโจทย์ 5 ข้อและคำถามทัศนคติ 5 ข้อ เข้าไปดูโจทย์ก่อนได้</li>
                <li>คลิปแนะนำตัวไม่เกิน 2 นาที อัปโหลดขึ้น YouTube</li>
              </ul>
            </div>
          </div>
        )}

        {view === "form" && (
          <>
            <div className="account">
              <Link href="/">หน้าแรก</Link>
              <span>{draft.email || SAMPLE}</span>
              <button type="button" onClick={signOut}>ออกจากระบบ</button>
            </div>
            <form className="panel" key={step} noValidate onSubmit={submit}>
              <h1 ref={heading} tabIndex={-1}>{TITLES[step]}</h1>
              {step < LAST ? (
                <>
                  <p className="lead">{steps[step].intro}</p>
                  {steps[step].blocks && <Blocks blocks={steps[step].blocks} />}
                  <div className="fields">
                    {steps[step].fields.filter((f) => isVisible(f, values)).map((f) => (
                      <Fragment key={f.id}>
                        {f.heading && <h2 className="fields__title">{f.heading}</h2>}
                        <FieldInput
                          field={f}
                          value={values[f.id] ?? ""}
                          error={errors[f.id] ?? ""}
                          photo={photo}
                          onChange={(v) => change(f.id, v)}
                          onPhoto={(p) => { setDraft({ photo: p }); check(f.id, values, p); }}
                          onBlur={() => values[f.id] && check(f.id)}
                        />
                      </Fragment>
                    ))}
                  </div>
                </>
              ) : (
                <Review onEdit={(n) => (left[n] ? fix(n) : goTo(n))} errors={errors} onConsent={(id) => setErrors((e) => ({ ...e, [id]: "" }))} />
              )}
              <div className="actions">
                {step > 0 && <button className="btn btn--quiet" type="button" onClick={() => goTo(step - 1)}>ย้อนกลับ</button>}
                <button className="btn" type="submit" disabled={sending || (step === LAST && incomplete >= 0)} aria-busy={sending} aria-describedby={step === LAST && incomplete >= 0 ? "blocked" : undefined}>
                  {step < LAST ? "ถัดไป" : sending ? "กำลังส่ง" : draft.submitted ? "ส่งฉบับแก้ไข" : "ส่งใบสมัคร"}
                </button>
              </div>
              {step === LAST && incomplete >= 0 && (
                <div className="blocked">
                  <p id="blocked">ยังส่งไม่ได้ เหลืออีก {leftTotal} ช่องที่ต้องกรอกหรือแก้</p>
                  <button className="btn btn--quiet btn--small" type="button" onClick={() => fix(incomplete)}>ไปช่องแรกที่เหลือ</button>
                </div>
              )}
              <p className="summary" role="status">{summary}</p>
              <p className="small">คำตอบโจทย์เก็บไว้ในเครื่องนี้ ปิดแล้วกลับมาทำต่อได้ ส่วนข้อมูลส่วนตัวจะหายเมื่อปิดแท็บ ใช้เครื่องร่วมกับคนอื่นให้กดออกจากระบบเมื่อเลิกใช้</p>
            </form>
          </>
        )}

        {view === "done" && draft.submitted && (
          <div className="panel">
            <h1 ref={heading} tabIndex={-1}>ส่งใบสมัครแล้ว</h1>
            <dl className="receipt">
              <div><dt>เลขที่ใบสมัคร</dt><dd>{draft.submitted.id}</dd></div>
              <div><dt>บันทึกล่าสุด</dt><dd>{when(draft.submitted.at)}</dd></div>
              <div><dt>บัญชี</dt><dd>{draft.email}</dd></div>
            </dl>
            <p className="lead">ประกาศผลที่หน้านี้ เข้าสู่ระบบด้วยบัญชีเดิมแล้วจะเห็นผล</p>
            <p className="small">ถ้าต้องแก้ ส่งใหม่ได้ก่อนปิดรับสมัคร ฉบับใหม่จะแทนฉบับเดิม</p>
            <div className="actions">
              <button className="btn btn--quiet" type="button" onClick={() => goTo(Object.values(values).some(Boolean) ? LAST : 0)}>แก้ไขใบสมัคร</button>
              <Link className="btn" href="/">กลับหน้าแรก</Link>
            </div>
          </div>
        )}

        {view === "done" && !draft.submitted && (
          <div className="panel">
            <h1 ref={heading} tabIndex={-1}>ตัวอย่างหน้าสมัครเสร็จ</h1>
            <p className="lead">
              ข้อมูลยังไม่ได้ถูกส่งไปไหน เมื่อต่อระบบแล้ว น้องจะเห็นเลขที่ใบสมัคร และกลับมาดูผลที่หน้านี้ได้
            </p>
            <div className="actions">
              <button className="btn btn--quiet" type="button" onClick={() => goTo(LAST)}>กลับไปดูใบสมัคร</button>
              <Link className="btn" href="/">กลับหน้าแรก</Link>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function Review({ onEdit, errors, onConsent }: { onEdit: (n: number) => void; errors: Record<string, string>; onConsent: (id: string) => void }) {
  const { values, photo, consents: given } = useSyncExternalStore(subscribe, getDraft, serverDraft);
  return (
    <>
      <p className="lead">ดูให้แน่ใจว่าถูกต้อง แก้ได้ทุกส่วน</p>
      {steps.map((s, i) => (
        <section className="review" key={s.title}>
          <header>
            <h2>{s.title}</h2>
            <button type="button" onClick={() => onEdit(i)} aria-label={`แก้ไข${s.title}`}>แก้ไข</button>
          </header>
          <dl>
            {s.fields.filter((f) => isVisible(f, values)).map((f) => {
              const missing = validate(f, values, photo?.name);
              return (
                <div key={f.id}>
                  <dt>{f.label}</dt>
                  <dd className={missing ? "error" : undefined}>
                    {missing || (f.type === "photo" ? photo?.name : display(f, values[f.id])) || "ไม่ได้ระบุ"}
                  </dd>
                </div>
              );
            })}
          </dl>
        </section>
      ))}
      <section className="consents">
        <h2>ความยินยอม</h2>
        {consents.map((c) => (
          <div key={c.id}>
            <label className="check">
              <input
                type="checkbox"
                id={c.id}
                checked={!!given[c.id]}
                aria-invalid={!!errors[c.id]}
                aria-describedby={errors[c.id] ? `${c.id}-note` : undefined}
                onChange={(e) => { setDraft({ consents: { ...given, [c.id]: e.target.checked } }); onConsent(c.id); }}
              />
              <span>{c.text}{c.optional && <span className="optional"> (ไม่บังคับ)</span>}</span>
            </label>
            {errors[c.id] && <p className="error" id={`${c.id}-note`}>{errors[c.id]}</p>}
          </div>
        ))}
        <details className="privacy">
          <summary>เราใช้ข้อมูลของน้องอย่างไร</summary>
          <ul>{privacyDetail.map((p) => <li key={p}>{p}</li>)}</ul>
        </details>
      </section>
    </>
  );
}

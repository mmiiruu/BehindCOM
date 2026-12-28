"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

/*
 * กล่องยืนยันและข้อความแจ้งเตือนมุมจอ เรียกจากที่ไหนก็ได้ด้วย ask() กับ toast()
 * <Feedback /> อยู่ใน Subpage.tsx แล้ว
 */

type Tone = "success" | "danger";
type Toast = { id: number; text: string; tone?: Tone; leaving?: boolean };
type Question = { title: string; text?: string; ok: string; cancel?: string; danger?: boolean };
type State = { toasts: Toast[]; question: (Question & { answer: (yes: boolean) => void }) | null };

const EMPTY: State = { toasts: [], question: null };
let state = EMPTY;
let nextId = 1;
const listeners = new Set<() => void>();

function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export function toast(text: string, tone?: Tone) {
  const id = nextId++;
  set({ toasts: [...state.toasts, { id, text, tone }] });
  setTimeout(() => set({ toasts: state.toasts.map((t) => (t.id === id ? { ...t, leaving: true } : t)) }), 3200);
  setTimeout(() => set({ toasts: state.toasts.filter((t) => t.id !== id) }), 3700);
}

/** แทน confirm() ของเบราว์เซอร์ ตอบ true เมื่อกดปุ่มหลัก */
export function ask(question: Question) {
  state.question?.answer(false);
  return new Promise<boolean>((resolve) => {
    set({
      question: {
        ...question,
        answer: (yes) => {
          set({ question: null });
          resolve(yes);
        },
      },
    });
  });
}

export function Feedback() {
  const { toasts, question } = useSyncExternalStore(subscribe, () => state, () => EMPTY);
  return (
    <>
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast${t.tone ? ` toast--${t.tone}` : ""}${t.leaving ? " is-leaving" : ""}`}>{t.text}</div>
        ))}
      </div>
      {question && <Dialog {...question} />}
    </>
  );
}

function Dialog({ title, text, ok, cancel = "ยกเลิก", danger, answer }: NonNullable<State["question"]>) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current?.showModal(), []);
  return (
    <dialog ref={dialog} className="dialog" aria-labelledby="ask-title" onClose={(e) => answer(e.currentTarget.returnValue === "ok")}>
      <form method="dialog">
        <div className="dialog__body">
          <h2 id="ask-title">{title}</h2>
          {text && <p>{text}</p>}
        </div>
        <div className="dialog__actions">
          <button className="button button--quiet" value="cancel">{cancel}</button>
          <button className={`button ${danger ? "button--danger" : "button--primary"}`} value="ok">{ok}</button>
        </div>
      </form>
    </dialog>
  );
}

"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { display, isVisible, pdpa, steps, type Values } from "@/form";

type SheetProps = { id: string; kicker: string; title: string; cancel: string; ok: string; onClose: () => void; onOk: () => void; children: ReactNode };

function Sheet({ id, kicker, title, cancel, ok, onClose, onOk, children }: SheetProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const body = useRef<HTMLDivElement>(null);

  useEffect(() => {
    dialog.current?.showModal();
    body.current?.focus();
  }, []);

  const close = (value: string) => dialog.current?.close(value);

  return (
    <dialog
      ref={dialog}
      className="dialog dialog--sheet"
      aria-labelledby={id}
      onClose={(e) => {
        const accepted = e.currentTarget.returnValue === "ok";
        onClose();
        if (accepted) onOk();
      }}
    >
      <header className="sheet__head">
        <div>
          <p className="kicker" lang="en">{kicker}</p>
          <h2 id={id}>{title}</h2>
        </div>
        <button className="sheet__close" type="button" aria-label="ปิด" onClick={() => close("")}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      </header>
      <div className="sheet__body" ref={body} tabIndex={0} role="region" aria-labelledby={id}>{children}</div>
      <div className="dialog__actions">
        <button className="button button--quiet" type="button" onClick={() => close("")}>{cancel}</button>
        <button className="button button--primary" type="button" onClick={() => close("ok")}>{ok}</button>
      </div>
    </dialog>
  );
}

export function PdpaDialog({ onClose, onAccept }: { onClose: () => void; onAccept: () => void }) {
  return (
    <Sheet id="pdpa-title" kicker="PDPA Privacy Notice" title={pdpa.title} cancel="ปิดหน้าต่าง" ok="รับทราบและยอมรับ" onClose={onClose} onOk={onAccept}>
      {pdpa.paragraphs.map((p) => <p key={p}>{p}</p>)}
    </Sheet>
  );
}

type ReviewProps = {
  email: string;
  values: Values;
  photoName?: string;
  editing: boolean;
  onClose: () => void;
  onEdit: (section: number) => void;
  onConfirm: () => void;
};

export function ReviewDialog({ email, values, photoName, editing, onClose, onEdit, onConfirm }: ReviewProps) {
  return (
    <Sheet
      id="review-title"
      kicker="Application Summary"
      title="ตรวจสอบข้อมูลใบสมัครก่อนยืนยัน"
      cancel="กลับไปแก้ไข"
      ok={editing ? "ยืนยันการแก้ไข" : "ยืนยันการส่งใบสมัคร"}
      onClose={onClose}
      onOk={onConfirm}
    >
      <p>
        กรุณาตรวจสอบความถูกต้องของข้อมูลพื้นฐาน คำตอบหมวดวิชาการ คำตอบหมวดทัศนคติทั้ง 5 ข้อ และลิงก์คลิปด้านล่าง ก่อนกดยืนยัน
        {editing ? " ฉบับใหม่จะแทนฉบับเดิม" : " หลังส่งแล้วยังแก้ไขได้จนถึงวันปิดรับสมัคร"}
      </p>
      {steps.map((s, i) => (
        <section className={`review${s.personal ? " review--short" : ""}`} key={s.title}>
          <div className="review__head">
            <h3>{s.nav ?? s.title}</h3>
            <button
              type="button"
              aria-label={`แก้ไข${s.nav ?? s.title}`}
              onClick={() => {
                onClose();
                requestAnimationFrame(() => onEdit(i));
              }}
            >
              แก้ไข
            </button>
          </div>
          <dl>
            {s.personal && <div><dt>อีเมล</dt><dd>{email}</dd></div>}
            {s.fields.filter((f) => isVisible(f, values)).map((f) => (
              <div key={f.id}>
                <dt>{f.label}</dt>
                <dd>{(f.type === "photo" ? photoName : display(f, values[f.id])) || (f.type === "file" ? "ยังไม่ได้แนบ" : "ไม่ได้ระบุ")}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </Sheet>
  );
}

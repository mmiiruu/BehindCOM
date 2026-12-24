"use client";

import { useState, type DragEvent } from "react";
import { MONTHS, type Field } from "@/form";
import type { Photo } from "./draft";

// ม.ปลายปีการศึกษานี้ เผื่อน้องที่เรียนเร็วหรือช้า
const YEARS = Array.from({ length: 10 }, (_, i) => 2556 - i);
// รูปถูกย่อในเครื่องก่อนส่ง จึงรับไฟล์ใหญ่ได้
const MAX_PHOTO = 15 * 1024 * 1024;

type Props = {
  field: Field;
  value: string;
  error: string;
  photo?: Photo;
  onChange: (value: string) => void;
  onPhoto: (photo?: Photo) => void;
  onBlur: () => void;
};

export function FieldInput({ field: f, value, error, photo, onChange, onPhoto, onBlur }: Props) {
  const noteId = `${f.id}-note`;
  const common = {
    id: f.id,
    "aria-invalid": !!error,
    "aria-describedby": error || f.hint || f.maxLength ? noteId : undefined,
    "aria-required": !f.optional,
  } as const;
  const label = (
    <>
      {f.label}
      {f.optional && <span className="optional"> (ไม่บังคับ)</span>}
    </>
  );
  const long = f.type === "textarea";
  const note = (
    <div className="note" id={noteId}>
      {error ? <p className="error">{error}</p> : f.hint && <p>{f.hint}</p>}
      {long && <p className="count">{value.length}/{f.maxLength}</p>}
    </div>
  );
  const cls = `field-row${f.half ? " field-row--half" : ""}`;
  const promptBlock = f.prompt ? <ChallengeCard prompt={f.prompt} /> : null;

  if (f.type === "choice")
    return (
      <fieldset className={cls} id={f.id} aria-describedby={error ? noteId : undefined}>
        <legend>{label}</legend>
        <div className="choices" data-invalid={!!error}>
          {f.options!.map((o) => (
            <label key={o}>
              <input type="radio" name={f.id} value={o} checked={value === o} onChange={() => onChange(o)} />
              <span>{o}</span>
            </label>
          ))}
        </div>
        {note}
      </fieldset>
    );

  if (f.type === "birthdate") {
    const parts = value ? value.split("/") : ["", "", ""];
    const set = (i: number, v: string) => onChange(parts.map((p, j) => (i === j ? v : p)).join("/"));
    const selects: [string, string, [string, string][]][] = [
      ["วัน", "bday-day", Array.from({ length: 31 }, (_, i) => [`${i + 1}`, `${i + 1}`])],
      ["เดือน", "bday-month", MONTHS.map((m, i) => [`${i + 1}`, m])],
      ["ปี พ.ศ.", "bday-year", YEARS.map((y) => [`${y}`, `${y}`])],
    ];
    return (
      <fieldset
        className={cls}
        id={f.id}
        aria-describedby={error ? noteId : undefined}
        onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && onBlur()}
      >
        <legend>{label}</legend>
        <div className="birthdate">
          {selects.map(([name, auto, options], i) => (
            <span className="select" key={name}>
              <select aria-label={name} autoComplete={auto} aria-invalid={!!error} value={parts[i]} onChange={(e) => set(i, e.target.value)}>
                <option value="" disabled>{name}</option>
                {options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
              </select>
            </span>
          ))}
        </div>
        {note}
      </fieldset>
    );
  }

  if (f.type === "photo") return (
    <>
      {promptBlock}
      <PhotoInput {...{ field: f, error, photo, onPhoto, cls }} />
    </>
  );

  return (
    <>
      {promptBlock}
      <div className={cls}>
        <label htmlFor={f.id}>{label}</label>
        {long ? (
          <textarea {...common} rows={5} maxLength={f.maxLength} value={value} onChange={(e) => onChange(e.target.value)} onBlur={onBlur} />
        ) : f.type === "select" ? (
          <span className="select">
            <select {...common} value={value} onChange={(e) => onChange(e.target.value)} onBlur={onBlur}>
              <option value="" disabled>เลือก</option>
              {f.options!.map((o) => <option key={o}>{o}</option>)}
            </select>
          </span>
        ) : (
          <input
            {...common}
            type={f.type}
            inputMode={f.type === "tel" ? "tel" : f.type === "url" ? "url" : undefined}
            autoComplete={f.autoComplete ?? "off"}
            maxLength={f.maxLength ?? (f.type === "tel" ? 14 : undefined)}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onBlur={onBlur}
          />
        )}
        {note}
      </div>
    </>
  );
}

function ChallengeCard({ prompt }: { prompt: NonNullable<Field["prompt"]> }) {
  return (
    <div className="field-row challenge">
      <h2 className="challenge__title">{prompt.title}</h2>
      {prompt.description.map((text, idx) => (
        <p className="challenge__desc" key={idx}>{text}</p>
      ))}
      {prompt.bullets && prompt.bullets.length > 0 && (
        <ul className="challenge__list">
          {prompt.bullets.map((item, idx) => (
            <li key={idx}>{item}</li>
          ))}
        </ul>
      )}
      {prompt.hint && <p className="challenge__hint">{prompt.hint}</p>}
      {prompt.example && (
        <p className="challenge__example">
          ตัวอย่างรูปแบบ: <code>{prompt.example}</code>
        </p>
      )}
      {prompt.image && (
        <div className="challenge__media">
          {/* eslint-disable-next-line @next/next/no-img-element -- ภาพประกอบโจทย์ */}
          <img src={prompt.image.src} alt={prompt.image.alt} />
        </div>
      )}
      {prompt.links && prompt.links.length > 0 && (
        <div className="challenge__links">
          {prompt.links.map((link) => (
            <a
              key={link.href}
              className="btn btn--quiet btn--small"
              href={link.href}
              target={link.external ? "_blank" : undefined}
              rel={link.external ? "noopener noreferrer" : undefined}
            >
              {link.label}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

function PhotoInput({ field: f, error, photo, onPhoto, cls }: Pick<Props, "field" | "error" | "photo" | "onPhoto"> & { cls: string }) {
  const [problem, setProblem] = useState("");
  const [over, setOver] = useState(false);
  const message = problem || error;

  const take = (file?: File) => {
    setOver(false);
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return setProblem("ไฟล์นี้ใช้ไม่ได้ เลือกไฟล์ JPG, PNG หรือ WebP");
    if (file.size > MAX_PHOTO) return setProblem("ไฟล์ใหญ่เกิน 15 MB ลองเลือกรูปอื่น");
    setProblem("");
    if (photo) URL.revokeObjectURL(photo.url);
    onPhoto({ name: file.name, url: URL.createObjectURL(file) });
  };
  const drop = (e: DragEvent) => {
    e.preventDefault();
    take(e.dataTransfer.files[0]);
  };

  return (
    <div className={cls}>
      <label htmlFor={f.id}>{f.label}</label>
      <div className="photo" data-over={over} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={drop}>
        {photo && (
          // eslint-disable-next-line @next/next/no-img-element -- รูปจากเครื่องผู้ใช้
          <img src={photo.url} alt="รูปที่เลือก" width={96} height={120} />
        )}
        <div>
          <p>{photo ? photo.name : "ลากรูปมาวาง หรือเลือกจากเครื่อง"}</p>
          <span className="photo__pick btn btn--quiet btn--small">
            {photo ? "เปลี่ยนรูป" : "เลือกรูป"}
            <input
              id={f.id}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              aria-invalid={!!message}
              aria-describedby={`${f.id}-note`}
              aria-required
              onChange={(e) => { take(e.target.files?.[0]); e.target.value = ""; }}
            />
          </span>
        </div>
      </div>
      <div className="note" id={`${f.id}-note`}>
        {message ? <p className="error">{message}</p> : <p>{f.hint}</p>}
      </div>
    </div>
  );
}

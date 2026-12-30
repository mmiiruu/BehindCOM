"use client";

import { useState, type DragEvent, type FocusEvent } from "react";
import { MONTHS, type Field } from "@/form";
import { MAX_FILE_BYTES } from "@/lib/upload";
import type { Photo } from "./draft";

// ม.3–ม.5 ปีการศึกษานี้ เผื่อน้องที่เรียนเร็วหรือช้า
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
  onFile: (file?: File) => void;
  onBlur: () => void;
};

export function FieldInput({ field: f, value, error, photo, onChange, onPhoto, onFile, onBlur }: Props) {
  if (f.type === "file") return <DocumentInput field={f} name={value} error={error} onFile={onFile} />;
  const errorId = `${f.id}-error`;
  const describedBy = [f.help && `${f.id}-help`, f.hint && `${f.id}-hint`, error && errorId].filter(Boolean).join(" ") || undefined;
  const cls = `field field--${f.half ? "m" : "l"}${error ? " has-error" : ""}`;
  const label = (
    <>
      {f.label}
      {f.optional ? <span className="optional"> (ถ้ามี)</span> : <span className="req" aria-hidden="true">*</span>}
    </>
  );
  const help = f.help && <p className="field__help" id={`${f.id}-help`}>{f.help}</p>;
  const hint = f.hint && <p className="field__hint" id={`${f.id}-hint`}>{f.hint}</p>;
  const problem = <p className="field__error" id={errorId}>{error}</p>;
  const leave = (e: FocusEvent) => !e.currentTarget.contains(e.relatedTarget) && onBlur();

  if (f.type === "choice")
    return (
      <fieldset className={cls} id={f.id} aria-describedby={describedBy} onBlur={leave}>
        <legend>{label}</legend>
        <div className="choices">
          {f.options!.map((o) => (
            <label className="choice" key={o}>
              <input type="radio" name={f.id} value={o} checked={value === o} onChange={() => onChange(o)} />
              {o}
            </label>
          ))}
        </div>
        {hint}
        {problem}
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
      <fieldset className={cls} id={f.id} aria-describedby={describedBy} onBlur={leave}>
        <legend>{label}</legend>
        <div className="birthdate">
          {selects.map(([name, auto, options], i) => (
            <select className="input" key={name} aria-label={name} autoComplete={auto} aria-invalid={!!error} value={parts[i]} onChange={(e) => set(i, e.target.value)}>
              <option value="" disabled>{name}</option>
              {options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
            </select>
          ))}
        </div>
        {hint}
        {problem}
      </fieldset>
    );
  }

  if (f.type === "photo") return <PhotoInput {...{ field: f, error, photo, onPhoto }} />;

  const common = {
    id: f.id,
    className: "input",
    value,
    "aria-invalid": !!error,
    "aria-describedby": describedBy,
    "aria-required": !f.optional,
    onBlur,
    onChange: (e: { target: { value: string } }) => onChange(e.target.value),
  } as const;

  return (
    <div className={cls}>
      <label className="field__label" htmlFor={f.id}>{label}</label>
      {help}
      {f.type === "textarea" ? (
        <>
          <textarea {...common} rows={6} maxLength={f.maxLength} />
          <span className="field__count" aria-hidden="true">{value.length}/{f.maxLength}</span>
        </>
      ) : f.type === "select" ? (
        <select {...common}>
          <option value="">— เลือก —</option>
          {f.options!.map((o) => <option key={o}>{o}</option>)}
        </select>
      ) : (
        <input
          {...common}
          type={f.type === "tel" ? "tel" : "text"}
          inputMode={f.type === "tel" ? "tel" : f.type === "youtube" ? "url" : undefined}
          spellCheck={f.type === "youtube" ? false : undefined}
          autoComplete={f.autoComplete ?? "off"}
          maxLength={f.maxLength ?? (f.type === "tel" ? 14 : undefined)}
        />
      )}
      {hint}
      {problem}
    </div>
  );
}

function PhotoInput({ field: f, error, photo, onPhoto }: Pick<Props, "field" | "error" | "photo" | "onPhoto">) {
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
    <div className={`field field--l${message ? " has-error" : ""}`}>
      <label className="field__label" htmlFor={f.id}>{f.label}<span className="req" aria-hidden="true">*</span></label>
      <div className="photo" data-over={over} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={drop}>
        {photo && (
          // eslint-disable-next-line @next/next/no-img-element -- รูปจากเครื่องผู้ใช้
          <img src={photo.url} alt="รูปที่เลือก" width={96} height={120} />
        )}
        <div>
          <p>{photo ? photo.name : "ลากรูปมาวาง หรือเลือกจากเครื่อง"}</p>
          <span className="photo__pick button button--small">
            {photo ? "เปลี่ยนรูป" : "เลือกรูป"}
            <input
              id={f.id}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              aria-invalid={!!message}
              aria-describedby={`${f.id}-error`}
              aria-required
              onChange={(e) => { take(e.target.files?.[0]); e.target.value = ""; }}
            />
          </span>
        </div>
      </div>
      {f.hint && <p className="field__hint">{f.hint}</p>}
      <p className="field__error" id={`${f.id}-error`}>{message}</p>
    </div>
  );
}

function DocumentInput({ field: f, name, error, onFile }: Pick<Props, "field" | "error" | "onFile"> & { name: string }) {
  const [problem, setProblem] = useState("");
  const [over, setOver] = useState(false);
  const message = problem || error;

  const take = (file?: File) => {
    setOver(false);
    if (!file) return;
    if (!/^(application\/pdf|image\/(jpeg|png|webp))$/.test(file.type)) return setProblem("ไฟล์นี้ใช้ไม่ได้ เลือกไฟล์ PDF, JPG หรือ PNG");
    if (file.size > MAX_FILE_BYTES) return setProblem("ไฟล์ใหญ่เกิน 10 MB ลองย่อไฟล์หรือเลือกไฟล์อื่น");
    setProblem("");
    onFile(file);
  };

  return (
    <div className={`field field--l${message ? " has-error" : ""}`}>
      <label className="field__label" htmlFor={f.id}>
        {f.label}
        {!f.optional && <span className="req" aria-hidden="true">*</span>}
      </label>
      {f.help && <p className="field__help" id={`${f.id}-help`}>{f.help}</p>}
      <div
        className="photo photo--doc"
        data-over={over}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); take(e.dataTransfer.files[0]); }}
      >
        <div>
          {name && <p aria-live="polite">{name}</p>}
          <div className="photo__actions">
            <span className="photo__pick button button--small">
              {name ? "เปลี่ยนไฟล์" : "เพิ่มไฟล์"}
              <input
                id={f.id}
                type="file"
                accept="application/pdf,image/jpeg,image/png,image/webp"
                aria-invalid={!!message}
                aria-describedby={[f.help && `${f.id}-help`, f.hint && `${f.id}-hint`, `${f.id}-error`].filter(Boolean).join(" ")}
                aria-required={!f.optional}
                onChange={(e) => { take(e.target.files?.[0]); e.target.value = ""; }}
              />
            </span>
            {name && <button className="button button--quiet button--small" type="button" onClick={() => { setProblem(""); onFile(); }}>เอาไฟล์ออก</button>}
          </div>
        </div>
      </div>
      {f.hint && <p className="field__hint" id={`${f.id}-hint`}>{f.hint}</p>}
      <p className="field__error" id={`${f.id}-error`}>{message}</p>
    </div>
  );
}

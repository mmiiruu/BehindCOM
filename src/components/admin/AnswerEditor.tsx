"use client";

import { useRef, useState } from "react";
import { isVisible, steps, type Field } from "@/form";
import { planEdit } from "@/lib/admin/fields";
import { adminService } from "@/lib/admin/service";
import type { ApplicantRecord } from "@/lib/admin/types";

type Props = { applicant: ApplicantRecord; onClose: () => void; onSaved: (a: ApplicantRecord) => void };

export function AnswerEditor({ applicant, onClose, onSaved }: Props) {
  const [values, setValues] = useState(applicant.values);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const box = useRef<HTMLElement>(null);

  const save = async () => {
    const { changed, next, problems } = planEdit(applicant.values, values);
    setErrors(problems);
    const first = Object.keys(problems)[0];
    if (first) {
      setNotice(`ยังเหลือ ${Object.keys(problems).length} ช่องที่ต้องแก้`);
      box.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    if (!changed.length) return onClose();
    setSaving(true);
    setNotice("");
    try {
      onSaved(await adminService.updateApplicantValues(applicant.id, Object.fromEntries(changed.map((f) => [f.id, next[f.id]]))));
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "แก้ไขข้อมูลไม่สำเร็จ");
      setSaving(false);
    }
  };

  const input = (f: Field) => {
    const common = {
      name: f.id,
      className: "input",
      autoComplete: "off",
      value: values[f.id] ?? "",
      "aria-invalid": !!errors[f.id],
      onChange: (e: { target: { value: string } }) => setValues((v) => ({ ...v, [f.id]: e.target.value })),
    };
    if (f.type === "textarea") return <textarea {...common} rows={5} maxLength={f.maxLength} />;
    if (f.options)
      return (
        <select {...common}>
          <option value="">ไม่ได้ระบุ</option>
          {f.options.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      );
    return <input {...common} maxLength={f.maxLength} placeholder={f.type === "birthdate" ? "วัน/เดือน/ปี พ.ศ. เช่น 14/5/2552" : undefined} />;
  };

  return (
    <section ref={box} aria-label="แก้ไขคำตอบทุกช่อง">
      {steps.map((s) => (
        <section className="card" key={s.title}>
          <h2 className="card__title">{s.nav ?? s.title}</h2>
          <div className="form-grid">
            {s.fields.filter((f) => f.type !== "photo" && f.type !== "file" && isVisible(f, values)).map((f) => (
              <label key={f.id} className={`field field--${f.type === "textarea" ? "l" : "m"}${errors[f.id] ? " has-error" : ""}`}>
                <span className="field__label">{f.label}</span>
                {input(f)}
                {errors[f.id] && <span className="field__error">{errors[f.id]}</span>}
              </label>
            ))}
          </div>
        </section>
      ))}
      <div className="form-actions adm-save">
        <p className="save-state is-error" role="alert">{notice}</p>
        <button className="button button--quiet" type="button" disabled={saving} onClick={onClose}>ยกเลิก</button>
        <button className="button button--primary" type="button" disabled={saving} onClick={save}>{saving ? "กำลังบันทึก…" : "บันทึกคำตอบ"}</button>
      </div>
    </section>
  );
}

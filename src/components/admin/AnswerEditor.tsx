"use client";

import { useState } from "react";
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

  const save = async () => {
    const { changed, next, problems } = planEdit(applicant.values, values);
    setErrors(problems);
    const first = Object.keys(problems)[0];
    if (first) {
      setNotice(`ยังเหลือ ${Object.keys(problems).length} ช่องที่ต้องแก้`);
      document.getElementById(`answer-${first}`)?.focus();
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
      id: `answer-${f.id}`,
      value: values[f.id] ?? "",
      "aria-invalid": !!errors[f.id],
      onChange: (e: { target: { value: string } }) => setValues((v) => ({ ...v, [f.id]: e.target.value })),
    };
    if (f.type === "textarea") return <textarea {...common} className="adm-textarea" maxLength={f.maxLength} />;
    if (f.options)
      return (
        <select {...common} className="adm-select">
          <option value="">ไม่ได้ระบุ</option>
          {f.options.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      );
    return <input {...common} className="adm-input" maxLength={f.maxLength} placeholder={f.type === "birthdate" ? "วัน/เดือน/ปี พ.ศ. เช่น 14/5/2552" : undefined} />;
  };

  return (
    <section className="adm-card adm-edit" aria-label="แก้ไขคำตอบทุกช่อง">
      <div className="adm-card__head">
        <h2>แก้ไขคำตอบทุกช่อง</h2>
      </div>
      {steps.map((s) => (
        <div key={s.title}>
          <h3>{s.title}</h3>
          <div className="adm-edit__grid">
            {s.fields.filter((f) => f.type !== "photo" && isVisible(f, values)).map((f) => (
              <div key={f.id} className={f.type === "textarea" ? "adm-edit__wide" : undefined}>
                <label htmlFor={`answer-${f.id}`}>{f.label}</label>
                {input(f)}
                {errors[f.id] && <p className="adm-field-error">{errors[f.id]}</p>}
              </div>
            ))}
          </div>
        </div>
      ))}
      {notice && <p className="adm-field-error" role="alert">{notice}</p>}
      <div className="adm-actions-row">
        <button className="btn btn--small" type="button" disabled={saving} onClick={save}>
          {saving ? "กำลังบันทึก..." : "บันทึกคำตอบ"}
        </button>
        <button className="btn btn--quiet btn--small" type="button" disabled={saving} onClick={onClose}>
          ยกเลิก
        </button>
      </div>
    </section>
  );
}

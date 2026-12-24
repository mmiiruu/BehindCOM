"use client";

import { useState } from "react";
import { adminService } from "@/lib/admin/service";
import type { ApplicantRecord } from "@/lib/admin/types";

export function WaitlistRank({ applicant, onSaved }: { applicant: ApplicantRecord; onSaved: (a: ApplicantRecord) => void }) {
  const [rank, setRank] = useState(String(applicant.waitlistRank ?? ""));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const save = async () => {
    const next = Number(rank);
    if (!Number.isInteger(next) || next < 1) return setError("ใส่เลขตั้งแต่ 1 ขึ้นไป");
    setSaving(true);
    setError("");
    try {
      onSaved(await adminService.updateApplicantStatus(applicant.id, "waitlist", next));
    } catch (e) {
      setError(e instanceof Error ? e.message : "บันทึกลำดับไม่สำเร็จ");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ marginTop: "var(--space-md)" }}>
      <label className="adm-sub" htmlFor="rank-input">ลำดับตัวสำรอง (คนอื่นจะเลื่อนให้เอง)</label>
      <div className="adm-row">
        <input id="rank-input" className="adm-input" type="number" min={1} value={rank} onChange={(e) => setRank(e.target.value)} />
        <button className="btn btn--small" type="button" disabled={saving} onClick={save}>
          {saving ? "กำลังบันทึก..." : "บันทึกลำดับ"}
        </button>
      </div>
      {error && <p className="adm-field-error" role="alert">{error}</p>}
    </div>
  );
}

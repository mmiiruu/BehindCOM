"use client";

import { useState } from "react";
import { adminService } from "@/lib/admin/service";

export function WaitlistPanel({ onDone }: { onDone: () => void }) {
  const [confirmBy, setConfirmBy] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  const promote = async () => {
    if (!confirm("เลื่อนตัวสำรองลำดับ 1 เป็นผ่านการคัดเลือกใช่ไหม")) return;
    setSaving(true);
    setNotice("");
    try {
      const a = await adminService.promoteWaitlist(confirmBy);
      setNotice(`${a.id} ${a.values.firstName} ${a.values.lastName} ผ่านการคัดเลือกแล้ว อย่าลืมติดต่อน้อง`);
      onDone();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "เรียกตัวสำรองไม่สำเร็จ");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="adm-card" style={{ marginBottom: "var(--space-lg)" }}>
      <div className="adm-card__head">
        <h2>เรียกตัวสำรอง</h2>
      </div>
      <div className="adm-row">
        <div>
          <label className="adm-sub" htmlFor="promote-by">ให้ยืนยันภายใน (ไม่ใส่ = ใช้วันของค่าย)</label>
          <input id="promote-by" className="adm-input" type="date" value={confirmBy} onChange={(e) => setConfirmBy(e.target.value)} />
        </div>
        <button className="btn btn--small" type="button" disabled={saving} onClick={promote}>
          {saving ? "กำลังบันทึก..." : "เรียกลำดับถัดไป"}
        </button>
      </div>
      {notice && <p className="adm-sub" role="status">{notice}</p>}
    </section>
  );
}

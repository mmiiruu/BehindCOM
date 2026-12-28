"use client";

import { useState } from "react";
import { ask } from "@/components/Feedback";
import { adminService } from "@/lib/admin/service";

export function WaitlistPanel({ onDone }: { onDone: () => void }) {
  const [confirmBy, setConfirmBy] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  const promote = async () => {
    if (!(await ask({ title: "เรียกตัวสำรองลำดับ 1?", text: "ผลของน้องจะเปลี่ยนเป็นผ่านการคัดเลือก", ok: "เรียกตัวสำรอง" }))) return;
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
    <section className="card adm-act">
      <h2 className="card__title">เรียกตัวสำรอง</h2>
      <div className="adm-row">
        <label>
          <span className="field__label">ให้ยืนยันภายใน (ไม่ใส่ = ใช้วันของค่าย)</span>
          <input className="input" type="date" value={confirmBy} onChange={(e) => setConfirmBy(e.target.value)} />
        </label>
        <button className="button button--primary" type="button" disabled={saving} onClick={promote}>{saving ? "กำลังบันทึก…" : "เรียกลำดับถัดไป"}</button>
      </div>
      {notice && <p className="field__hint" role="status">{notice}</p>}
    </section>
  );
}

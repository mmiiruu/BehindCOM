"use client";

import { useState } from "react";
import { adminService } from "@/lib/admin/service";

export function ExpirePanel({ onDone }: { onDone: () => void }) {
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  const expire = async () => {
    if (!confirm("ปิดสิทธิ์คนที่เลยกำหนดทั้งหมด หลังจากนี้แม้ขยายวันยืนยัน น้องกลุ่มนี้จะกดยืนยันไม่ได้แล้ว ทำต่อไหม")) return;
    setSaving(true);
    setNotice("");
    try {
      const { ids } = await adminService.expireLate();
      setNotice(ids.length ? `ปิดสิทธิ์แล้ว ${ids.length} คน: ${ids.join(", ")}` : "ทุกคนในรายการนี้ถูกปิดสิทธิ์ไว้แล้ว");
      onDone();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "ปิดสิทธิ์ไม่สำเร็จ");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="adm-card" style={{ marginBottom: "var(--space-lg)" }}>
      <div className="adm-card__head">
        <h2>คนที่เลยกำหนดยืนยันสิทธิ์</h2>
      </div>
      <p className="adm-sub">ปิดสิทธิ์ก่อนเรียกตัวสำรองมาแทน เพื่อไม่ให้คนเดิมกลับมายืนยันได้ถ้าขยายวันภายหลัง</p>
      <div className="adm-actions-row">
        <button className="btn btn--small" type="button" disabled={saving} onClick={expire}>
          {saving ? "กำลังบันทึก..." : "ปิดสิทธิ์ทั้งหมด"}
        </button>
      </div>
      {notice && <p className="adm-sub" role="status">{notice}</p>}
    </section>
  );
}

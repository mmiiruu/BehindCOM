"use client";

import { useState } from "react";
import { ask } from "@/components/Feedback";
import { adminService } from "@/lib/admin/service";

export function ExpirePanel({ onDone }: { onDone: () => void }) {
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  const expire = async () => {
    const sure = await ask({ title: "ปิดสิทธิ์คนที่เลยกำหนดทั้งหมด?", text: "หลังจากนี้แม้ขยายวันยืนยัน น้องกลุ่มนี้จะกดยืนยันไม่ได้แล้ว", ok: "ปิดสิทธิ์ทั้งหมด", danger: true });
    if (!sure) return;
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
    <section className="card adm-act">
      <h2 className="card__title">คนที่เลยกำหนดยืนยันสิทธิ์</h2>
      <p className="card__sub">ปิดสิทธิ์ก่อนเรียกตัวสำรองมาแทน เพื่อไม่ให้คนเดิมกลับมายืนยันได้ถ้าขยายวันภายหลัง</p>
      <div className="actions">
        <button className="button button--danger button--small" type="button" disabled={saving} onClick={expire}>{saving ? "กำลังบันทึก…" : "ปิดสิทธิ์ทั้งหมด"}</button>
      </div>
      {notice && <p className="field__hint" role="status">{notice}</p>}
    </section>
  );
}

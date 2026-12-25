"use client";

import { useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { adminService } from "@/lib/admin/service";
import type { CampSettings } from "@/lib/admin/types";

export default function AdminSettingsPage() {
  return <AdminShell>{(user) => <SettingsContent canEdit={user.role === "admin"} />}</AdminShell>;
}

function SettingsContent({ canEdit }: { canEdit: boolean }) {
  const [saved, setSaved] = useState<CampSettings | null>(null);
  const [form, setForm] = useState<CampSettings | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    adminService
      .getSettings()
      .then((data) => {
        if (!active) return;
        setSaved(data);
        setForm(data);
      })
      .catch((e) => active && setError(e instanceof Error ? e.message : "โหลดการตั้งค่าไม่สำเร็จ"));
    return () => {
      active = false;
    };
  }, []);

  if (error) return <div className="adm-state adm-state--error">{error}</div>;
  if (!saved || !form) return <div className="adm-state">กำลังโหลดการตั้งค่า...</div>;

  const set = (patch: Partial<CampSettings>) => setForm({ ...form, ...patch });
  const dirty = JSON.stringify(saved) !== JSON.stringify(form);

  const save = async () => {
    setSaving(true);
    setNotice("");
    try {
      if (form.announce && !saved.announce) {
        const { byStatus } = await adminService.getDashboardStats();
        const undecided = byStatus.pending + byStatus.reviewing;
        const warning = undecided ? `ยังมี ${undecided} คนที่ยังไม่ตัดสินผล ` : "";
        if (!confirm(`${warning}เปิดประกาศผลแล้วน้องทุกคนจะเห็นผลของตัวเองทันที ยืนยันไหม`)) return;
      }
      const next = await adminService.updateSettings(form);
      setSaved(next);
      setForm(next);
      setNotice("บันทึกการตั้งค่าแล้ว");
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "บันทึกไม่สำเร็จ");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="adm-head">
        <div>
          <h1>ตั้งค่าค่าย</h1>
          <p>{canEdit ? "มีผลกับหน้าสมัครทันทีที่บันทึก" : "ดูได้อย่างเดียว เฉพาะ Admin ที่แก้ได้"}</p>
        </div>
      </div>
      <section className="adm-card">
        <fieldset disabled={!canEdit || saving} style={{ border: 0, padding: 0, margin: 0 }}>
          <label className="adm-check">
            <input type="checkbox" role="switch" checked={form.open} onChange={(e) => set({ open: e.target.checked })} />
            เปิดรับสมัคร
          </label>
          <div className="adm-setting">
            <label htmlFor="close-at">รับสมัครถึงวันที่</label>
            <input id="close-at" className="adm-input" type="date" value={form.closeAt} onChange={(e) => set({ closeAt: e.target.value })} />
            <p className="adm-sub">รับถึงสิ้นวันนั้นตามเวลาไทย ขยายเวลาได้โดยเลื่อนวัน เว้นว่าง = ปิดด้วยสวิตช์อย่างเดียว</p>
          </div>
          <div className="adm-setting">
            <label className="adm-check">
              <input type="checkbox" role="switch" checked={form.announce} onChange={(e) => set({ announce: e.target.checked })} />
              เปิดประกาศผล
            </label>
            <p className="adm-sub">ปิดอยู่ น้องจะยังไม่เห็นผลใดๆ แม้ตัดสินแล้ว</p>
          </div>
          <div className="adm-setting">
            <label htmlFor="confirm-by">ยืนยันสิทธิ์ภายในวันที่</label>
            <input id="confirm-by" className="adm-input" type="date" value={form.confirmBy} onChange={(e) => set({ confirmBy: e.target.value })} />
            <p className="adm-sub">ยืนยันได้ถึงสิ้นวันนั้นตามเวลาไทย เว้นว่าง = ไม่มีกำหนด</p>
          </div>
          {canEdit && (
            <button className="btn btn--small" type="button" disabled={!dirty || saving} onClick={save}>
              {saving ? "กำลังบันทึก..." : "บันทึกการตั้งค่า"}
            </button>
          )}
        </fieldset>
        {notice && <p className="adm-sub" role="status">{notice}</p>}
      </section>
    </>
  );
}

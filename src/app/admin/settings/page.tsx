"use client";

import { useState } from "react";
import { useViewer } from "@/components/admin/AdminShell";
import { Head, Loading, Problem, when } from "@/components/admin/ui";
import { ask } from "@/components/Feedback";
import { update } from "@/lib/admin/cache";
import { useSettings } from "@/lib/admin/data";
import { adminService } from "@/lib/admin/service";
import type { CampSettings } from "@/lib/admin/types";

export default function AdminSettingsPage() {
  const { role, known } = useViewer();
  const { data: saved, error, reload } = useSettings();
  // เก็บเฉพาะช่องที่แก้ แล้วส่งไปแค่นั้น จะได้ไม่ทับช่องที่คนอื่นเพิ่งแก้
  const [patch, setPatch] = useState<Partial<CampSettings>>({});
  const [notice, setNotice] = useState<{ bad: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const canEdit = role === "admin";

  const head = <Head title="ตั้งค่าค่าย" note={known && !canEdit ? "ดูได้อย่างเดียว ผู้ดูแลระบบเท่านั้นที่แก้ได้" : "มีผลกับหน้าสมัครทันทีที่บันทึก"} />;
  if (!saved) return <>{head}{error ? <Problem message={error} retry={() => void reload()} /> : <Loading />}</>;

  const form = { ...saved, ...patch };
  const changed = Object.fromEntries(Object.entries(patch).filter(([k, v]) => saved[k as keyof CampSettings] !== v)) as Partial<CampSettings>;
  const dirty = Object.keys(changed).length > 0;
  const set = (p: Partial<CampSettings>) => {
    setNotice(null);
    setPatch({ ...patch, ...p });
  };

  const save = async () => {
    setSaving(true);
    setNotice(null);
    try {
      if (changed.announce) {
        const { byStatus } = await adminService.getDashboardStats();
        const undecided = byStatus.pending + byStatus.reviewing;
        const sure = await ask({
          title: "ประกาศผลเลยไหม?",
          text: `${undecided ? `ยังมี ${undecided} คนที่ยังไม่ตัดสินผล ` : ""}เปิดประกาศผลแล้วน้องทุกคนจะเห็นผลของตัวเองทันที`,
          ok: "ประกาศผล",
        });
        if (!sure) return;
      }
      const next = await adminService.updateSettings(changed);
      update<CampSettings>("settings", () => next);
      setPatch({});
      setNotice({ bad: false, text: "บันทึกแล้ว" });
    } catch (e) {
      setNotice({ bad: true, text: e instanceof Error ? e.message : "บันทึกไม่สำเร็จ" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {head}
      <fieldset className="adm-settings" disabled={!canEdit || saving}>
        <section className="card">
          <h2 className="card__title">รับสมัคร</h2>
          <label className="adm-switch">
            <span>เปิดรับสมัคร<small>ปิดแล้วน้องจะส่งหรือแก้ใบสมัครไม่ได้</small></span>
            <input type="checkbox" role="switch" checked={form.open} onChange={(e) => set({ open: e.target.checked })} />
          </label>
          <label className="adm-date">
            <span>วันสุดท้ายที่รับสมัคร<small>{form.closeAt ? `รับถึงสิ้นวันที่ ${when(form.closeAt)}` : "ยังไม่กำหนด จะรับไปจนกว่าจะปิดเอง"}</small></span>
            <input className="input" type="date" value={form.closeAt} onChange={(e) => set({ closeAt: e.target.value })} />
          </label>
        </section>
        <section className="card">
          <h2 className="card__title">ประกาศผล</h2>
          <label className="adm-switch">
            <span>ให้น้องเห็นผล<small>ปิดไว้ น้องจะไม่เห็นผลแม้ตัดสินแล้ว</small></span>
            <input type="checkbox" role="switch" checked={form.announce} onChange={(e) => set({ announce: e.target.checked })} />
          </label>
          <label className="adm-date">
            <span>วันสุดท้ายที่ยืนยันสิทธิ์<small>{form.confirmBy ? `ยืนยันได้ถึงสิ้นวันที่ ${when(form.confirmBy)}` : "ยังไม่กำหนด ยืนยันได้เรื่อยๆ"}</small></span>
            <input className="input" type="date" value={form.confirmBy} onChange={(e) => set({ confirmBy: e.target.value })} />
          </label>
        </section>
        {canEdit && (
          <div className="actions">
            <button className="button button--primary" type="button" disabled={!dirty} onClick={save}>{saving ? "กำลังบันทึก" : "บันทึกการตั้งค่า"}</button>
            {dirty && !saving && <button className="button button--quiet" type="button" onClick={() => setPatch({})}>ยกเลิก</button>}
          </div>
        )}
      </fieldset>
      {notice && <p className={notice.bad ? "field__error" : "field__hint"} role="status">{notice.text}</p>}
    </>
  );
}

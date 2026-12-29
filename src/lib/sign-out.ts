"use client";

import { ask } from "@/components/Feedback";
import { clearDraft, getDraft, unsent } from "@/components/register/draft";
import { clearAdminCache } from "./admin/cache";

/** ออกจากระบบ ลบร่างและข้อมูลหลังบ้านในแท็บนี้ แล้วโหลดหน้าใหม่ทั้งหน้า */
export async function signOut(to = "/") {
  if (unsent(getDraft())) {
    const sure = await ask({
      title: "ออกจากระบบเลยไหม?",
      text: "คำตอบที่กรอกไว้แต่ยังไม่ได้ส่งจะหายไปจากเครื่องนี้",
      ok: "ออกจากระบบ",
      cancel: "กลับไปกรอกต่อ",
      danger: true,
    });
    if (!sure) return;
  }
  await fetch("/api/auth/signout", { method: "POST" }).catch(() => {});
  clearAdminCache();
  clearDraft();
  location.assign(to);
}

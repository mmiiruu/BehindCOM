"use client";

import { useEffect, useState } from "react";
import { load, read, rememberStaff, wasStaff } from "./admin/cache";
import { canAccessAdmin } from "./admin/permissions";
import { adminService } from "./admin/service";
import type { AdminSession } from "./admin/types";
import { loadSession } from "./session";

const CHECKED = "camp-role-checked";

/** ควรแสดงเมนูทีมงานไหม เรียก show ทันทีที่พอรู้ แล้วเรียกซ้ำเมื่อถามบทบาทจากชีตเสร็จ */
async function findStaff(show: (yes: boolean) => void) {
  const me = await loadSession();
  if (me.staff) rememberStaff(true);
  // เครื่องของทีมงานเห็นเมนูแม้ยังไม่ล็อกอิน กดแล้วจะไปหน้าเข้าสู่ระบบ
  show(wasStaff());
  if (!me.user || me.staff) return;
  // ชีตตอบช้า ผู้สมัครทั่วไปจึงถามแค่ครั้งเดียวต่อแท็บ
  if (!wasStaff() && sessionStorage.getItem(CHECKED)) return;
  await load("session", () => adminService.getSession(), 300_000);
  const user = read<AdminSession>("session").data?.user;
  if (!user) return;
  sessionStorage.setItem(CHECKED, "1");
  rememberStaff(canAccessAdmin(user.role));
  show(canAccessAdmin(user.role));
}

export function useStaff() {
  const [staff, setStaff] = useState(false);
  useEffect(() => {
    let live = true;
    findStaff((yes) => live && setStaff(yes)).catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  return staff;
}

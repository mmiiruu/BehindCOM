"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { camp } from "@/content";
import { load, read, rememberStaff, wasStaff } from "@/lib/admin/cache";
import { canAccessAdmin } from "@/lib/admin/permissions";
import { adminService } from "@/lib/admin/service";
import type { AdminSession } from "@/lib/admin/types";
import { ApplyLink } from "./ApplyLink";

const links = [
  { href: "#about", label: "เกี่ยวกับค่าย" },
  { href: "#dates", label: "กำหนดการ" },
  { href: "#who", label: "คุณสมบัติ" },
  { href: "#faq", label: "คำถาม" },
  { href: "#contact", label: "ติดต่อ" },
];

const CHECKED = "camp-role-checked";

/** ควรแสดงปุ่มหลังบ้านไหม เรียก show ทันทีที่พอรู้ แล้วเรียกซ้ำเมื่อถามบทบาทจากชีตเสร็จ */
async function findStaff(show: (yes: boolean) => void) {
  const res = await fetch("/api/auth/me", { cache: "no-store" });
  if (!res.ok) return;
  const me: { user: object | null; staff?: boolean } = await res.json();
  if (me.staff) rememberStaff(true);
  // เครื่องของทีมงานเห็นปุ่มแม้ยังไม่ล็อกอิน กดแล้วจะไปหน้าเข้าสู่ระบบ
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

export function SiteNav() {
  const menu = useRef<HTMLDialogElement>(null);
  const [staff, setStaff] = useState(false);

  useEffect(() => {
    let live = true;
    findStaff((yes) => live && setStaff(yes)).catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  const items = links.map((l) => (
    <a key={l.href} href={l.href} onClick={() => menu.current?.close()}>
      {l.label}
    </a>
  ));

  return (
    <header className="nav">
      <a className="wordmark" href="#top">{camp.name}</a>
      <nav className="nav__links" aria-label="เมนูหลัก">{items}</nav>
      {staff && <Link className="btn btn--quiet btn--small nav__staff" href="/admin">หลังบ้าน</Link>}
      <ApplyLink className="btn--small">สมัคร</ApplyLink>
      <button className="nav__toggle" type="button" onClick={() => menu.current?.showModal()}>
        เมนู
      </button>
      <dialog ref={menu} className="menu" aria-label="เมนู" onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
        <div className="menu__in">
          <button className="menu__close" type="button" onClick={() => menu.current?.close()}>ปิด</button>
          <nav aria-label="เมนูบนมือถือ">
            {items}
            {staff && <Link href="/admin">หลังบ้าน</Link>}
          </nav>
        </div>
      </dialog>
    </header>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { camp } from "@/content";
import { rememberStaff, wasStaff } from "@/lib/admin/cache";
import { ApplyLink } from "./ApplyLink";

const links = [
  { href: "#about", label: "เกี่ยวกับค่าย" },
  { href: "#dates", label: "กำหนดการ" },
  { href: "#who", label: "คุณสมบัติ" },
  { href: "#faq", label: "คำถาม" },
  { href: "#contact", label: "ติดต่อ" },
];

export function SiteNav() {
  const menu = useRef<HTMLDialogElement>(null);
  const [staff, setStaff] = useState(false);

  useEffect(() => {
    let live = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((me: { user: object | null; staff?: boolean }) => {
        if (!me.user) rememberStaff(false);
        if (live) setStaff(!!me.user && (!!me.staff || wasStaff()));
      })
      .catch(() => {});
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

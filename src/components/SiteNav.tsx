"use client";

import { useRef } from "react";
import { camp } from "@/content";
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
  const items = links.map((l) => (
    <a key={l.href} href={l.href} onClick={() => menu.current?.close()}>
      {l.label}
    </a>
  ));

  return (
    <header className="nav">
      <a className="wordmark" href="#top">{camp.name}</a>
      <nav className="nav__links" aria-label="เมนูหลัก">{items}</nav>
      <ApplyLink className="btn--small">สมัคร</ApplyLink>
      <button className="nav__toggle" type="button" onClick={() => menu.current?.showModal()}>
        เมนู
      </button>
      <dialog ref={menu} className="menu" aria-label="เมนู" onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
        <div className="menu__in">
          <button className="menu__close" type="button" onClick={() => menu.current?.close()}>ปิด</button>
          <nav aria-label="เมนูบนมือถือ">{items}</nav>
        </div>
      </dialog>
    </header>
  );
}

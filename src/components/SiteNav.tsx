"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useSession } from "@/lib/session";
import { ApplyLink } from "./ApplyLink";
import { Avatar } from "./Avatar";

const sections = [
  { id: "about", label: "เกี่ยวกับค่าย" },
  { id: "activity", label: "กิจกรรม" },
  { id: "schedule", label: "กำหนดการ" },
  { id: "faq", label: "FAQ" },
  { id: "location", label: "สถานที่" },
  { id: "contact", label: "ติดต่อ" },
];

/** ส่วนที่กำลังอ่านอยู่ ใช้ไฮไลต์เมนูให้รู้ว่าอยู่ตรงไหนของหน้า */
function useActiveSection() {
  const [active, setActive] = useState("");
  useEffect(() => {
    const targets = sections.map((s) => document.getElementById(s.id)).filter((el): el is HTMLElement => !!el);
    const spy = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) setActive(entry.target.id);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    targets.forEach((el) => spy.observe(el));
    const onTop = () => { if (window.scrollY < 200) setActive(""); };
    window.addEventListener("scroll", onTop, { passive: true });
    return () => { spy.disconnect(); window.removeEventListener("scroll", onTop); };
  }, []);
  return active;
}

export function SiteNav() {
  const { user } = useSession();
  const active = useActiveSection();
  const [open, setOpen] = useState(false);

  // เมนูมือถือ: ล็อกการเลื่อนหน้า ปิดด้วย Esc และปิดเองเมื่อขยายจอจนเป็นเมนูแบบเต็ม
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    root.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    const wide = window.matchMedia("(min-width: 1024px)");
    const onWide = () => { if (wide.matches) setOpen(false); };
    window.addEventListener("keydown", onKey);
    wide.addEventListener("change", onWide);
    return () => {
      root.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onWide);
    };
  }, [open]);

  const close = () => setOpen(false);
  const account = user ? "/profile" : "/login";

  return (
    <>
      <a className="landing-skip" href="#main">ข้ามไปยังเนื้อหา</a>
      <aside className="landing-rail" aria-label="ลิงก์ด่วน">
        <Link className="landing-rail__logo" href="/" aria-label="หลังจอ — หน้าแรก">
          <Image src="/images/logo.svg" alt="" width={66} height={83} unoptimized />
        </Link>
        <Link className="landing-rail__profile" href={account} aria-label={user ? "ไปหน้าโปรไฟล์" : "เข้าสู่ระบบเพื่อดูโปรไฟล์"}>
          {user ? <Avatar user={user} /> : (
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.6" /><path d="M4.5 20c1-3.8 3.8-5.8 7.5-5.8s6.5 2 7.5 5.8" /></svg>
          )}
          <span>โปรไฟล์</span>
        </Link>
        <span className="landing-rail__side" aria-hidden="true">LHANGJOR · COMSCI</span>
      </aside>
      <header className={`landing-header${open ? " is-open" : ""}`}>
        <Link className="landing-header__brand" href="/" aria-label="หลังจอ COMSCI — หน้าแรก" onClick={close}>
          <Image src="/images/logo.svg" alt="" width={66} height={83} unoptimized />
          <span>หลังจอ <small>COMSCI CAMP</small></span>
        </Link>
        <nav className="landing-header__nav" aria-label="เมนูหลัก">
          {sections.map((section) => (
            <a key={section.id} href={`#${section.id}`} aria-current={active === section.id ? "location" : undefined}>{section.label}</a>
          ))}
        </nav>
        <Link className="landing-header__account" href={account}>
          {user ? "โปรไฟล์" : "เข้าสู่ระบบ"}<span aria-hidden="true"> ↗</span>
        </Link>
        <button
          className="landing-header__toggle"
          type="button"
          aria-expanded={open}
          aria-controls="landing-menu"
          aria-label={open ? "ปิดเมนู" : "เปิดเมนู"}
          onClick={() => setOpen((v) => !v)}
        >
          <span aria-hidden="true" />
        </button>
        <div className="landing-menu" id="landing-menu" hidden={!open}>
          <nav aria-label="เมนูมือถือ">
            <ol>
              {sections.map((section, index) => (
                <li key={section.id}>
                  <a href={`#${section.id}`} onClick={close} aria-current={active === section.id ? "location" : undefined}>
                    <span className="landing-menu__num" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                    {section.label}
                    <span className="landing-menu__arrow" aria-hidden="true">→</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>
          <div className="landing-menu__actions">
            <ApplyLink className="landing-button landing-button--primary" onClick={close}>สมัครเข้าค่าย <span aria-hidden="true">↗</span></ApplyLink>
            <Link className="landing-button landing-button--outline" href={account} onClick={close}>
              {user ? "โปรไฟล์ของฉัน" : "เข้าสู่ระบบ"}
            </Link>
          </div>
        </div>
      </header>
      {open && <div className="landing-menu__backdrop" aria-hidden="true" onClick={close} />}
    </>
  );
}

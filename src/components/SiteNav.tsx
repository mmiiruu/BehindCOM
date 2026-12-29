"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { camp } from "@/content";
import { useSession } from "@/lib/session";
import { Avatar } from "./Avatar";

const sections = [
  { id: "top", label: "หน้าแรก" },
  { id: "about", label: "เกี่ยวกับค่าย" },
  { id: "activity", label: "กิจกรรมในค่าย" },
  { id: "schedule", label: "กำหนดการ" },
  { id: "sponsors", label: camp.sponsors.length ? "ผู้จัดและผู้สนับสนุน" : "ผู้จัด" },
];
const LAST = sections.length - 1;
const number = (i: number) => String(i + 1).padStart(2, "0");
const element = (i: number) => document.getElementById(sections[i].id)!;

/** ความสูงของแถบบนบนมือถือ (จอใหญ่เป็น 0) */
const topOffset = () => parseFloat(getComputedStyle(element(0)).scrollMarginTop) || 0;

/** ส่วนที่อยู่ช่วงบนของจอตอนนี้ */
function sectionAtScroll() {
  // ล่างสุดของหน้าให้นับเป็นส่วนสุดท้ายเสมอ แม้ส่วนนั้นจะสั้น
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) return LAST;
  const line = topOffset() + innerHeight * 0.35;
  return Math.max(0, sections.findLastIndex((_, i) => element(i).getBoundingClientRect().top <= line));
}

/** แถบด้านซ้ายของหน้าแรก (มือถือเป็นแถบบน) ตัวเลข 01–05 เลื่อนตามตำแหน่งในหน้า */
export function SiteNav() {
  const { user } = useSession();
  const [active, setActive] = useState(0);
  const [atTop, setAtTop] = useState(true);
  const [flash, setFlash] = useState(false);
  const shown = useRef(0);
  /** ระหว่างเลื่อนไปตามที่กด ให้ค้างเลขปลายทางไว้ */
  const lockUntil = useRef(0);
  const flashTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  function show(i: number, withLabel = true) {
    if (i === shown.current) return;
    shown.current = i;
    setActive(i);
    if (!withLabel) return;
    setFlash(true);
    clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setFlash(false), 1600);
  }

  useEffect(() => {
    const sync = (withLabel: boolean) => {
      if (Date.now() >= lockUntil.current) show(sectionAtScroll(), withLabel);
      setAtTop(scrollY < 4);
    };
    const onScroll = () => sync(true);
    const onEnd = () => {
      lockUntil.current = 0;
      sync(true);
    };
    const first = requestAnimationFrame(() => sync(false));
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    addEventListener("scrollend", onEnd);
    return () => {
      cancelAnimationFrame(first);
      clearTimeout(flashTimer.current);
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
      removeEventListener("scrollend", onEnd);
    };
  }, []);

  function goTo(target: number) {
    const i = Math.max(0, Math.min(LAST, target));
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    show(i);
    lockUntil.current = Date.now() + (still ? 0 : 1200);
    element(i).scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
  }

  /** ลิงก์ยังเป็น #ชื่อส่วน เปิดได้แม้ JS ไม่ทำงาน */
  const follow = (e: MouseEvent, i: number) => {
    e.preventDefault();
    goTo(i);
  };

  /** ถ้าอ่านส่วนนี้ลงมาไกลแล้วให้กลับไปหัวของส่วนก่อน แล้วค่อยไปส่วนก่อนหน้า */
  function goPrev() {
    const deep = element(active).getBoundingClientRect().top - topOffset() < -innerHeight * 0.4;
    goTo(deep ? active : active - 1);
  }

  return (
    <header className="sidebar">
      <a className="sidebar__logo" href="#top" onClick={(e) => follow(e, 0)} aria-label="Lhangjor — กลับขึ้นด้านบน">
        <Image src="/images/logo.svg" alt="" width={66} height={83} unoptimized loading="eager" />
      </a>

      <Link className="sidebar__account" href={user ? "/profile" : "/login"} aria-label={user ? `โปรไฟล์ของ ${user.name || user.email}` : "เข้าสู่ระบบ / สมัครสมาชิก"}>
        {user ? (
          <Avatar user={user} />
        ) : (
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.5" r="3.8" /><path d="M4.5 20c1.2-3.8 4-5.6 7.5-5.6s6.3 1.8 7.5 5.6" /></svg>
        )}
      </Link>

      <nav className={`pager${flash ? " is-flash" : ""}`} style={{ "--i": active } as CSSProperties} aria-label="ส่วนต่างๆ ของหน้า">
        <button className="pager__btn pager__btn--prev" type="button" aria-label="ส่วนก่อนหน้า" disabled={active === 0 && atTop} onClick={goPrev}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4.5h14M6 17l6-6 6 6" /></svg>
        </button>
        <div className="pager__window">
          <ol className="pager__list">
            {sections.map(({ id, label }, i) => (
              <li key={id}>
                <a className="pager__num" href={`#${id}`} onClick={(e) => follow(e, i)} aria-current={i === active || undefined}>
                  <span className="sr-only">{label} </span>{number(i)}
                </a>
              </li>
            ))}
          </ol>
        </div>
        <button className="pager__btn pager__btn--next" type="button" aria-label="ส่วนถัดไป" disabled={active === LAST} onClick={() => goTo(active + 1)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 7l6 6 6-6M5 19.5h14" /></svg>
        </button>
        <p className="pager__label" aria-hidden="true"><b>{number(active)}</b>{sections[active].label}</p>
      </nav>

      <a className={`chevrons${active === LAST ? " is-off" : ""}`} href={`#${sections[Math.min(active + 1, LAST)].id}`} onClick={(e) => follow(e, active + 1)} aria-label="เลื่อนไปส่วนถัดไป">
        {sections.map(({ id }) => (
          <svg key={id} viewBox="0 0 80 50" aria-hidden="true"><path d="M7 7 40 40 73 7" /></svg>
        ))}
      </a>
    </header>
  );
}

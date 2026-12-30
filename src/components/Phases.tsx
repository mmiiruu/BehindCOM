"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { camp } from "@/content";
import { rangeText } from "@/lib/dates";
import { currentPhase, useToday } from "@/lib/today";

type Id = keyof typeof camp.phases;
const ids = Object.keys(camp.phases) as Id[];
const phases = Object.values(camp.phases);

const ICONS: Record<Id, ReactNode> = {
  // ใบสมัครกับดินสอ
  apply: <path d="M18 11V5.5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h5M8 8h6M8 12h4M14 20.5l.6-2.7 5-5 2.1 2.1-5 5Z" />,
  // โทรโข่ง
  announce: <path d="M4 10v4a1 1 0 0 0 1 1h3l9 4.5v-15L8 9H5a1 1 0 0 0-1 1ZM8.5 15l1.3 5h2.7l-1.2-3.7M20.5 10v4" />,
  // คนกับเครื่องหมายถูก
  confirm: <><circle cx="9.5" cy="8" r="3.7" /><path d="M3 20c.8-3.8 3.2-5.7 6.5-5.7 1.5 0 2.8.4 3.9 1.2M14.5 18.5l2.3 2.3 4.5-4.8" /></>,
  // นาฬิกาทราย
  reserve: <path d="M6 3.5h12M6 20.5h12M7.5 3.5v3.3c0 2.3 4.5 3.7 4.5 5.2s-4.5 2.9-4.5 5.2v3.3M16.5 3.5v3.3c0 2.3-4.5 3.7-4.5 5.2s4.5 2.9 4.5 5.2v3.3" />,
  // เต็นท์
  camp: <path d="M12 5 3 20h18ZM12 5l-1.3-2M12 5l1.3-2M12 12l-4 8M12 12l4 8" />,
};

/** กำหนดการในหน้าแรก ลูกศรเดียวต่อกันห้าช่วง มีหมุดสลับบนล่าง หมุดเด้งขึ้นครั้งเดียวเมื่อเลื่อนมาถึง */
export function Phases() {
  const current = currentPhase(phases, useToday());
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const el = list.current;
    // ถ้าอยู่บนจอแล้วหรือปิด animation ไว้ ให้เห็นทันที ไม่ซ่อนก่อน
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches || el.getBoundingClientRect().top < innerHeight) return;
    el.dataset.pop = "wait";
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        el.dataset.pop = "in";
        seen.disconnect();
      },
      { threshold: 0.35 },
    );
    seen.observe(el);
    return () => {
      seen.disconnect();
      delete el.dataset.pop;
    };
  }, []);

  return (
    <ol className="landing-phases" ref={list}>
      {phases.map((phase, i) => (
        <li key={phase.title} style={{ "--i": i } as CSSProperties} aria-current={i === current ? "step" : undefined}>
          <span className="landing-phases__line" aria-hidden="true" />
          {i === phases.length - 1 && (
            <svg className="landing-phases__arrow" viewBox="0 0 70 108" aria-hidden="true"><path d="M17 17 53 54 17 91" /></svg>
          )}
          <span className="landing-phases__node" aria-hidden="true" />
          <div className="landing-phases__item">
            <span className="landing-phases__pin" aria-hidden="true">
              <svg className="landing-phases__drop" viewBox="0 0 96 96"><path d="M48 114 14 82A48 48 0 1 1 82 82Z" /></svg>
              <svg className="landing-phases__icon" viewBox="0 0 24 24">{ICONS[ids[i]]}</svg>
            </span>
            <div>
              <h3>{phase.title}</h3>
              <time dateTime={phase.start}>{rangeText(phase)}</time>
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}

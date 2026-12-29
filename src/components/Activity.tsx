"use client";

import Image from "next/image";
import { useEffect, useEffectEvent, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { flushSync } from "react-dom";
import { camp } from "@/content";
import { Sparkle } from "./Sprite";

const { tracks } = camp;
const COUNT = tracks.length;
/** นานพอให้อ่านคำอธิบายจบ */
const DELAY = 9000;
/** ระยะที่คำอธิบายเลื่อนเข้าออก */
const SHIFT = 48;

// มีสำเนาหน้าหลังอย่างละชุด การ์ดจึงเลื่อนวนได้ไม่รู้จบ ใบจริงอยู่ชุดกลาง
const slides = [...tracks, ...tracks, ...tracks];
/** ไม่ให้ ๆ หลุดไปขึ้นต้นบรรทัดใหม่ */
const keepRepeat = (text: string) => text.replaceAll(" ๆ", "\u00a0ๆ");
const real = (i: number) => ((i % COUNT) + COUNT) % COUNT;

/** กิจกรรมในค่าย: การ์ดเลื่อนเอง คำอธิบายด้านซ้ายเลื่อนตามการ์ด */
export function Activity() {
  /** dir = ทิศที่เลื่อนครั้งล่าสุด (1 ไปข้างหน้า, -1 ย้อนกลับ, 0 ยังไม่เคยเลื่อน) */
  const [{ index, dir }, setAt] = useState({ index: COUNT, dir: 0 });
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const at = useRef(COUNT);
  const box = useRef<HTMLDivElement>(null);
  const settleTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const swipeFrom = useRef<number | null>(null);
  const current = real(index);
  const paused = hovered || focused;

  /** ถ้าหยุดอยู่ที่ใบสำเนา ให้กระโดดกลับไปใบจริงโดยไม่มีภาพเคลื่อนไหว */
  function settle() {
    const home = COUNT + real(at.current);
    if (home === at.current || !box.current) return;
    at.current = home;
    box.current.classList.add("is-jumping");
    flushSync(() => setAt((a) => ({ ...a, index: home })));
    void box.current.offsetWidth;
    box.current.classList.remove("is-jumping");
  }

  function goTo(i: number) {
    if (i === at.current) return;
    setAt({ index: i, dir: i > at.current ? 1 : -1 });
    at.current = i;
    clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(settle, 900);
  }

  function move(delta: number) {
    settle();
    goTo(at.current + delta);
  }

  // class พวกนี้ใส่ตรงที่ element เพราะ Reveal.tsx ก็ใส่ class ที่กล่องเดียวกัน
  useEffect(() => {
    void box.current?.offsetWidth;
    box.current?.classList.add("is-ready");
    return () => clearTimeout(settleTimer.current);
  }, []);

  const advance = useEffectEvent(() => {
    if (!document.hidden) move(1);
  });
  useEffect(() => {
    if (paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(advance, DELAY);
    return () => clearInterval(timer);
  }, [paused, current]);

  const hover = { onMouseEnter: () => setHovered(true), onMouseLeave: () => setHovered(false) };
  const focus = { onFocus: () => setFocused(true), onBlur: () => setFocused(false) };

  function onPointerUp(e: PointerEvent) {
    if (swipeFrom.current === null) return;
    const dx = e.clientX - swipeFrom.current;
    swipeFrom.current = null;
    if (Math.abs(dx) > 40) move(dx < 0 ? 1 : -1);
  }

  return (
    <section className="activity" id="activity" aria-labelledby="activity-title">
      <Sparkle className="sparkle--faint activity__spark-a" />
      <Sparkle className="sparkle--gold activity__spark-b" />

      <div className="activity__intro">
        <p className="eyebrow" lang="en">WORKSHOP<br />PREVIEW</p>
        <h2 className="activity__title" id="activity-title">เนื้อหากิจกรรมในค่าย</h2>
        <div className="activity__leads" {...hover}>
          {tracks.map((t, i) => {
            const on = i === current;
            const style = on ? { "--from": `${dir * SHIFT}px` } : dir ? { translate: `${-dir * SHIFT}px 0` } : undefined;
            return (
              <p key={t.id} id={`track-${t.id}`} className={`activity__lead${on ? " is-active" : ""}`} data-moved={dir ? "" : undefined} style={style as CSSProperties}>
                <strong>{keepRepeat(t.hook)}</strong> {keepRepeat(t.lead)}
              </p>
            );
          })}
        </div>

        <div className="carousel__controls" {...focus}>
          <button className="carousel__btn carousel__btn--prev" type="button" aria-label="สายก่อนหน้า" aria-controls="activity-track" onClick={() => move(-1)}>
            <svg aria-hidden="true"><use href="#chevrons-left" /></svg>
          </button>
          <button className="carousel__btn carousel__btn--next" type="button" aria-label="สายถัดไป" aria-controls="activity-track" onClick={() => move(1)}>
            <svg aria-hidden="true"><use href="#chevrons-left" /></svg>
          </button>
          <div className="carousel__dots" role="group" aria-label="เลือกสาย">
            {tracks.map((t, i) => (
              <button key={t.id} type="button" aria-label={t.title} aria-current={i === current || undefined} onClick={() => goTo(COUNT + i)} />
            ))}
          </div>
        </div>
      </div>

      <div ref={box} className="carousel" aria-roledescription="carousel" aria-label="สายกิจกรรมในค่าย" {...focus}>
        {["tl", "tr", "bl", "br"].map((corner) => (
          <span key={corner} className={`carousel__corner carousel__corner--${corner}`} aria-hidden="true" />
        ))}
        <div className="carousel__card">
          <div className="carousel__viewport" {...hover}>
            <ul
              className="carousel__track"
              id="activity-track"
              style={{ transform: `translateX(${-index * 100}%)` }}
              onPointerDown={(e) => {
                if (e.pointerType !== "mouse") swipeFrom.current = e.clientX;
              }}
              onPointerUp={onPointerUp}
              onPointerCancel={() => {
                swipeFrom.current = null;
              }}
            >
              {slides.map((t, i) => {
                const copy = i < COUNT || i >= COUNT * 2;
                return (
                  <li
                    key={i}
                    className={`carousel__slide${i === index ? " is-active" : ""}`}
                    {...(copy ? { "aria-hidden": true, inert: true } : { role: "group", "aria-roledescription": "slide", "aria-label": `${real(i) + 1} / ${COUNT}` })}
                  >
                    <article className={`activity-card activity-card--${t.id}`} aria-describedby={copy ? undefined : `track-${t.id}`}>
                      <div className="activity-card__art">
                        <Image src={t.image} alt={`ตัวละครสาย ${t.title}`} width={920} height={936} unoptimized loading="eager" fetchPriority="low" />
                      </div>
                      <h3 className={`activity-card__title${t.title.length > 8 ? " activity-card__title--long" : ""}`}>{t.title}</h3>
                    </article>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

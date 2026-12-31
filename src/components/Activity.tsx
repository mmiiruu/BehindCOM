"use client";

import Image from "next/image";
import { useRef, useState, type PointerEvent } from "react";
import { camp, type Track } from "@/content";

/** วางไอคอนตกแต่งเฉพาะแต่ละสายรอบๆ รูปมาสคอตเดิม เพื่อไม่เสียเอกลักษณ์ของภาพต้นฉบับ */
function TrackDecor({ id }: { id: Track["id"] }) {
  if (id === "ai") {
    return (
      <svg className="landing-track__decor" viewBox="0 0 320 200" aria-hidden="true">
        <g fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M40 58 84 94 52 146" opacity=".45" />
          <path d="M276 52 232 90 268 148" opacity=".45" />
          <circle cx="40" cy="58" r="6" />
          <circle cx="84" cy="94" r="4" />
          <circle cx="52" cy="146" r="5" />
          <circle cx="276" cy="52" r="5" />
          <circle cx="232" cy="90" r="4" />
          <circle cx="268" cy="148" r="6" />
        </g>
        <g fill="currentColor" opacity=".55">
          <path d="M56 32l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" />
          <path d="M262 114l1.6 4.4 4.4 1.6-4.4 1.6-1.6 4.4-1.6-4.4-4.4-1.6 4.4-1.6z" />
        </g>
      </svg>
    );
  }
  if (id === "web") {
    return (
      <svg className="landing-track__decor" viewBox="0 0 320 200" aria-hidden="true">
        <g fill="none" stroke="currentColor" strokeWidth="1.5" opacity=".42">
          <rect x="24" y="42" width="58" height="40" rx="6" />
          <path d="M24 54h58" />
          <rect x="238" y="108" width="58" height="44" rx="6" />
          <path d="M238 120h58M250 134h24M250 142h16" />
        </g>
        <text x="260" y="64" fill="currentColor" opacity=".55" fontSize="22" fontFamily="monospace" textAnchor="middle">&lt;/&gt;</text>
      </svg>
    );
  }
  if (id === "game") {
    return (
      <svg className="landing-track__decor" viewBox="0 0 320 200" aria-hidden="true">
        <g fill="none" stroke="currentColor" strokeWidth="1.6" opacity=".48">
          <rect x="34" y="46" width="22" height="22" rx="4" transform="rotate(-14 45 57)" />
          <polygon points="274,44 290,70 258,70" />
          <path d="M46 138v22M35 149h22" strokeLinecap="round" />
          <circle cx="268" cy="142" r="10" />
          <circle cx="250" cy="126" r="4" />
        </g>
      </svg>
    );
  }
  if (id === "iot") {
    return (
      <svg className="landing-track__decor" viewBox="0 0 320 200" aria-hidden="true">
        <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity=".46">
          <path d="M22 68h42l14 14h18" />
          <path d="M30 136h36l12-12" />
          <path d="M298 66h-42l-14 14h-18" />
          <path d="M290 136h-36l-12-12" />
          <circle cx="22" cy="68" r="3.5" />
          <circle cx="298" cy="66" r="3.5" />
          <rect x="44" y="100" width="20" height="20" rx="3" />
          <path d="M254 96a16 16 0 0 1 16 16M258 102a10 10 0 0 1 10 10" />
        </g>
      </svg>
    );
  }
  return (
    <svg className="landing-track__decor" viewBox="0 0 320 200" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" opacity=".46">
        <path d="M52 46 72 54v16c0 14-9 22-20 28-11-6-20-14-20-28V54l20-8Z" />
        <rect x="252" y="114" width="32" height="24" rx="4" />
        <path d="M259 114v-8a9 9 0 0 1 18 0v8" />
        <path d="M36 142h28M42 150h16" strokeLinecap="round" />
        <path d="M254 58h28M260 66h18" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** ระยะห่างแบบวงกลม (loop ไม่รู้จบ) ให้การ์ดที่อยู่ใกล้สุดอยู่ซ้าย-ขวา (-2, -1, 0, 1, 2) */
function circularOffset(index: number, active: number, total: number) {
  let diff = (index - active) % total;
  if (diff > total / 2) diff -= total;
  if (diff < -total / 2) diff += total;
  return diff;
}

/** ป้ายสรุป 3 ข้อใต้ hook ปิดไว้ก่อน เปลี่ยนเป็น true เพื่อเปิดกลับ */
const SHOW_POINTS: boolean = false;

/** ข้อความบนการ์ด */
function TrackBody({ track }: { track: Track }) {
  return (
    <div className="landing-track__body">
      <h3>{track.title}</h3>
      <p className="landing-track__hook">{track.hook}</p>
      {SHOW_POINTS && (
        <ul className="landing-track__points">
          {track.points.map((point) => <li key={point}>{point}</li>)}
        </ul>
      )}
      <div className="landing-track__detail">
        <p className="landing-track__lead">{track.lead}</p>
      </div>
    </div>
  );
}

export function Activity() {
  const tracks = camp.tracks;
  const total = tracks.length;
  const [active, setActive] = useState(0);
  const dragStart = useRef<number | null>(null);
  /** ลากเสร็จแล้วเบราว์เซอร์ยิง click ตามมา ต้องข้ามไม่ให้เลื่อนซ้ำ */
  const swiped = useRef(false);

  const go = (next: number) => setActive(((next % total) + total) % total);
  const prev = () => go(active - 1);
  const next = () => go(active + 1);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    dragStart.current = e.clientX;
    swiped.current = false;
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (dragStart.current === null) return;
    const dx = e.clientX - dragStart.current;
    dragStart.current = null;
    if (Math.abs(dx) > 48) {
      swiped.current = true;
      if (dx < 0) next();
      else prev();
    }
  };

  return (
    <section
      className="landing-section landing-activity"
      id="activity"
      aria-labelledby="activity-title"
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") prev();
        if (e.key === "ArrowRight") next();
      }}
    >
      <div className="landing-activity__head">
        <h2 id="activity-title">ในค่ายทำอะไรบ้าง?</h2>
      </div>

      <div
        className="landing-carousel"
        role="region"
        aria-roledescription="carousel"
        aria-label="สายกิจกรรมในค่าย"
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => { dragStart.current = null; }}
      >
        <div className="landing-carousel__stage">
          {/* การ์ดล่องหนในสภาพเปิดเต็ม จองความสูงเท่าใบที่ยาวที่สุด แถบจุดด้านล่างจึงไม่ขยับตอนเลื่อน */}
          {tracks.map((track) => (
            <div key={track.id} className="landing-track is-ghost" aria-hidden="true">
              <div className="landing-track__visual" />
              <TrackBody track={track} />
            </div>
          ))}
          {tracks.map((track, index) => {
            const offset = circularOffset(index, active, total);
            const isCenter = offset === 0;
            const slot = offset === 0 ? "center" : offset === -1 ? "prev" : offset === 1 ? "next" : offset < 0 ? "far-prev" : "far-next";

            return (
              <article
                key={track.id}
                className={`landing-track landing-track--${track.id} is-${slot}`}
                aria-hidden={!isCenter}
                onClick={() => { if (!isCenter && !swiped.current) go(index); }}
              >
                <div className="landing-track__visual" aria-hidden="true">
                  <div className="landing-track__grid" />
                  <div className="landing-track__glow" />
                  <div className="landing-track__ring" />
                  <TrackDecor id={track.id} />
                  <Image
                    src={track.image}
                    alt=""
                    width={320}
                    height={320}
                    unoptimized
                    draggable={false}
                    className="landing-track__img"
                  />
                </div>

                <TrackBody track={track} />
              </article>
            );
          })}
        </div>

        <button className="landing-carousel__btn landing-carousel__btn--prev" type="button" onClick={prev} aria-label="กิจกรรมก่อนหน้า">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6 9 12l6 6" /></svg>
        </button>
        <button className="landing-carousel__btn landing-carousel__btn--next" type="button" onClick={next} aria-label="กิจกรรมถัดไป">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
        </button>
      </div>

      <div className="landing-carousel__dots" role="tablist" aria-label="เลือกสายกิจกรรม">
        {tracks.map((track, index) => (
          <button
            key={track.id}
            type="button"
            role="tab"
            aria-selected={index === active}
            aria-label={track.title}
            className={`landing-carousel__dot ${index === active ? "is-active" : ""}`}
            onClick={() => go(index)}
          />
        ))}
      </div>
    </section>
  );
}

"use client";

import type { CSSProperties } from "react";
import { currentPhase, useToday } from "@/lib/today";

/** การ์ดกำหนดการสลับซ้ายขวา ช่วงที่กำลังเกิดขึ้นหรือช่วงถัดไปจะเรืองแสง */
export function Phases({ phases }: { phases: { title: string; date: string; end: string }[] }) {
  const current = currentPhase(phases, useToday());
  return (
    <ol className="phases">
      {phases.map((p, i) => (
        <li
          key={p.title}
          className={`phase phase--${i % 2 ? "left" : "right"}`}
          style={{ "--i": i, "--delay": `${i * 0.12}s` } as CSSProperties}
          aria-current={i === current ? "step" : undefined}
        >
          <span className="phase__node" aria-hidden="true" />
          <div className="phase__card">
            <p className="phase__label">PHASE {i + 1}</p>
            <h3 className="phase__title">{p.title}</h3>
            <p className="phase__date">{p.date}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

"use client";

import dynamic from "next/dynamic";
import { camp, type Look } from "@/content";
import { Ring } from "./Ring";

// โหลดเฉพาะตอนเลือกใช้
const Road = dynamic(() => import("./Road").then((m) => m.Road));

/** ภาพประกอบของเว็บ เลือกแบบได้ที่ camp.look ใน src/content.ts · progress ใช้กับหน้าสมัคร 0 ถึง 1 */
export function Scene({ place, progress = 0, look = camp.look }: { place: "hero" | "close" | "side"; progress?: number; look?: Look }) {
  if (look === "road") {
    if (place === "hero") return <Road scroll melt />;
    if (place === "close") return <Road day={1} travel={300} scroll />;
    return <Road day={progress === 1 ? 1 : progress * 0.85} travel={progress * 204} />;
  }
  if (place === "hero") return <Ring behind=".hero h1" />;
  if (place === "close") return <Ring whole={1} rising />;
  return <Ring whole={progress} />;
}

"use client";

import { useSyncExternalStore } from "react";

const never = () => () => {};
const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Bangkok" });

/** วันนี้ตามเวลาไทย แบบ "2026-12-28" ตอนสร้างหน้าบนเซิร์ฟเวอร์ยังเป็น "" */
export const useToday = () => useSyncExternalStore(never, today, () => "");

/** ลำดับของช่วงแรกที่ยังไม่จบ ถ้าจบหมดแล้วได้ช่วงสุดท้าย */
export function currentPhase(phases: { end: string }[], day: string) {
  if (!day) return -1;
  const i = phases.findIndex((p) => p.end >= day);
  return i < 0 ? phases.length - 1 : i;
}

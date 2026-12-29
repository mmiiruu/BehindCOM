"use client";

import type { Values } from "@/form";
import type { ApplyResult, ApplyRules } from "./apply";
import { sessionExpired } from "./session";
import { DIRECT_BYTES, PART_CHARS } from "./upload";

/** สถานะใบสมัครของบัญชีที่ล็อกอิน ready = false คือทีมงานยังไม่ได้ต่อชีต */
export type ApplyStatus = ({ ready: false; submitted: false } | ({ ready: true } & ApplyRules & ({ submitted: false } | { submitted: true; id: string; at: string })));
export type SavedAnswers = { id: string; at: string; values: Values; consents: Record<string, boolean>; hasPhoto: boolean; files: string[] };

/** code คือ error ที่ API ตอบมา หรือ "offline" เมื่อต่อเซิร์ฟเวอร์ไม่ได้ */
export class ApplyError extends Error {
  constructor(readonly code: string, readonly status = 0, readonly body: { field?: string; message?: string } = {}) {
    super(code);
  }
}

async function call<T>(path: string, send?: object): Promise<T> {
  const res = await fetch(path, {
    cache: "no-store",
    ...(send && { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(send) }),
  }).catch(() => {
    throw new ApplyError("offline");
  });
  const body = await res.json().catch(() => ({}));
  if (res.ok) return body;
  if (res.status === 401) sessionExpired();
  throw new ApplyError(body.error ?? "unavailable", res.status, body);
}

export const getStatus = () => call<ApplyStatus>("/api/apply");
export const getAnswers = () => call<SavedAnswers>("/api/apply/answers");
export const sendApplication = (payload: object) => call<{ id: string; at: string }>("/api/apply", payload);
/** ไฟล์เล็กแนบไปกับใบสมัครเลย ไฟล์ใหญ่ส่งขึ้นไปก่อนทีละส่วน แล้วใบสมัครอ้างถึงด้วยรหัส */
export async function uploadFile(data: string): Promise<{ data: string } | { upload: { id: string; parts: number } }> {
  if (data.length <= (DIRECT_BYTES / 3) * 4) return { data };
  const id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
  const parts = Math.ceil(data.length / PART_CHARS);
  for (let index = 0; index < parts; index++)
    await call("/api/apply/upload", { id, index, data: data.slice(index * PART_CHARS, (index + 1) * PART_CHARS) });
  return { upload: { id, parts } };
}

export const sendAnswer = (answer: "confirmed" | "declined") => call<{ result: ApplyResult }>("/api/apply/confirm", { answer });

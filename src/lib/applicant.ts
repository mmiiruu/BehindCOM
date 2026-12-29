"use client";

import type { Values } from "@/form";
import type { ApplyResult, ApplyRules } from "./apply";
import { sessionExpired } from "./session";

/** สถานะใบสมัครของบัญชีที่ล็อกอิน ready = false คือทีมงานยังไม่ได้ต่อชีต */
export type ApplyStatus = ({ ready: false; submitted: false } | ({ ready: true } & ApplyRules & ({ submitted: false } | { submitted: true; id: string; at: string })));
export type SavedAnswers = { id: string; at: string; values: Values; consents: Record<string, boolean>; hasPhoto: boolean };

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
export const sendAnswer = (answer: "confirmed" | "declined") => call<{ result: ApplyResult }>("/api/apply/confirm", { answer });

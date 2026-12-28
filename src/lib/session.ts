"use client";

import { useEffect, useSyncExternalStore } from "react";

/*
 * ใครล็อกอินอยู่ ใช้ร่วมกันทุกหน้า สิทธิ์จริงเซิร์ฟเวอร์ตรวจจากคุกกี้ทุกครั้ง
 * ไฟล์นี้อยู่ในหน้าแรกด้วย อย่า import src/form.ts เข้ามา (โจทย์ทั้งชุดจะติดมา)
 */

export type SessionUser = { email: string; name: string };
/** staff = อยู่ใน ADMIN_EMAILS */
type Session = { ready: boolean; user: SessionUser | null; staff: boolean };

const UNKNOWN: Session = { ready: false, user: null, staff: false };
let state = UNKNOWN;
let job: Promise<Session> | undefined;
const listeners = new Set<() => void>();

function set(next: Session) {
  state = next;
  listeners.forEach((l) => l());
  return next;
}

/** ถามเซิร์ฟเวอร์ครั้งเดียวต่อการโหลดหน้า ถ้าถามไม่ได้ให้ถือว่ายังไม่ได้ล็อกอิน */
export const loadSession = () =>
  (job ??= fetch("/api/auth/me", { cache: "no-store" })
    .then((r) => (r.ok ? (r.json() as Promise<{ user: SessionUser | null; staff?: boolean }>) : Promise.reject()))
    .then(({ user, staff }) => set({ ready: true, user, staff: !!staff }))
    .catch(() => set({ ready: true, user: null, staff: false })));

/** เซิร์ฟเวอร์ตอบว่าหมดเวลาเข้าสู่ระบบแล้ว */
export const sessionExpired = () => set({ ready: true, user: null, staff: false });

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export function useSession() {
  const session = useSyncExternalStore(subscribe, () => state, () => UNKNOWN);
  useEffect(() => void loadSession(), []);
  return session;
}

/*
 * หลังล็อกอิน Google เซิร์ฟเวอร์พากลับมาที่ /register เสมอ (ยกเว้นหน้าหลังบ้าน)
 * จึงจำหน้าที่จะไปต่อไว้ในแท็บนี้ แล้วให้หน้า /register พาไปอีกที
 */
const NEXT = "camp-next";

/** รับเฉพาะที่อยู่ในเว็บนี้ */
export const safeNext = (next: string | null, fallback = "/profile") => (next && /^\/(?![/\\])/.test(next) ? next : fallback);

export function rememberNext(path: string) {
  try {
    sessionStorage.setItem(NEXT, path);
  } catch {}
}

export function takeNext() {
  try {
    const next = sessionStorage.getItem(NEXT);
    sessionStorage.removeItem(NEXT);
    return next && safeNext(next);
  } catch {
    return null;
  }
}

export const loginUrl = (next: string, result = "") => `/login?${new URLSearchParams({ next, ...(result && { login: result }) })}`;

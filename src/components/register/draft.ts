import type { Values } from "@/form";

/*
 * ร่างใบสมัคร อยู่ใน sessionStorage ของแท็บนี้เท่านั้น
 * รีเฟรชแล้วยังอยู่ ปิดแท็บแล้วหาย เพราะมีข้อมูลสุขภาพและน้องอาจใช้เครื่องโรงเรียน
 * ตอนต่อระบบเก็บใบสมัคร ให้เปลี่ยนที่ไฟล์นี้
 */

export type Photo = { name: string; url: string };
export type Draft = {
  signedIn: boolean;
  /** อีเมลของบัญชีที่ล็อกอิน */
  email: string;
  step: number;
  /** ไปได้ไกลสุดถึงขั้นไหน */
  reached: number;
  values: Values;
  consents: Record<string, boolean>;
  photo?: Photo;
  savedPhoto?: boolean;
  done: boolean;
  /** ส่งเข้าชีตแล้ว */
  submitted?: { id: string; at: string };
};

const KEY = "camp-draft";
const EMPTY: Draft = { signedIn: false, email: "", step: 0, reached: 0, values: {}, consents: {}, done: false };

let state = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

export const serverDraft = () => EMPTY;

export function getDraft() {
  if (!loaded) {
    loaded = true;
    try {
      state = { ...EMPTY, ...JSON.parse(sessionStorage.getItem(KEY) ?? "{}") };
    } catch {
      // เบราว์เซอร์ไม่ให้ใช้ storage ก็กรอกต่อได้ แค่รีเฟรชแล้วหาย
    }
  }
  return state;
}

export function setDraft(patch: Partial<Draft>) {
  state = { ...state, ...patch };
  try {
    // รูปอยู่ในหน่วยความจำเท่านั้น เก็บลง storage ไม่ได้
    sessionStorage.setItem(KEY, JSON.stringify({ ...state, photo: undefined }));
  } catch {}
  listeners.forEach((l) => l());
}

export function clearDraft() {
  if (state.photo) URL.revokeObjectURL(state.photo.url);
  setDraft({ ...EMPTY, photo: undefined });
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

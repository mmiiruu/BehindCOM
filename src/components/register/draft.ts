import { steps, type Values } from "@/form";

/*
 * ร่างใบสมัคร แยกเก็บสองที่
 *   ข้อมูลส่วนตัว (step ที่เป็น personal) อยู่ใน sessionStorage ปิดแท็บแล้วหาย เพราะน้องอาจใช้เครื่องโรงเรียน
 *   คำตอบโจทย์ อยู่ใน localStorage ปิดแล้วกลับมาทำต่อได้ ลบเมื่อส่งแล้ว ออกจากระบบ หรือเปลี่ยนบัญชี
 */

export type Photo = { name: string; url: string };
export type Draft = {
  signedIn: boolean;
  /** อีเมลของบัญชีที่ล็อกอิน */
  email: string;
  step: number;
  values: Values;
  consents: Record<string, boolean>;
  photo?: Photo;
  savedPhoto?: boolean;
  done: boolean;
  /** ส่งเข้าชีตแล้ว */
  submitted?: { id: string; at: string };
};

const KEY = "camp-draft";
const ANSWERS_KEY = "camp-answers";
const ANSWER_IDS = steps.filter((s) => !s.personal).flatMap((s) => s.fields.map((f) => f.id));
const EMPTY: Draft = { signedIn: false, email: "", step: 0, values: {}, consents: {}, done: false };

let state = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

export const serverDraft = () => EMPTY;

export function getDraft() {
  if (!loaded) {
    loaded = true;
    try {
      state = { ...EMPTY, ...JSON.parse(sessionStorage.getItem(KEY) ?? "{}") };
      const kept = JSON.parse(localStorage.getItem(ANSWERS_KEY) ?? "null") as Pick<Draft, "email" | "values"> | null;
      if (kept && (!state.email || state.email === kept.email))
        state = { ...state, email: kept.email, values: { ...kept.values, ...state.values } };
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
    const answers = Object.fromEntries(ANSWER_IDS.filter((id) => state.values[id]).map((id) => [id, state.values[id]]));
    if (state.done || !Object.keys(answers).length) localStorage.removeItem(ANSWERS_KEY);
    else localStorage.setItem(ANSWERS_KEY, JSON.stringify({ email: state.email, values: answers }));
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

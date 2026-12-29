import { steps, type Values } from "@/form";

/*
 * ร่างใบสมัคร แยกเก็บสองที่
 *   ข้อมูลส่วนตัว (step ที่เป็น personal) อยู่ใน sessionStorage ปิดแท็บแล้วหาย เพราะน้องอาจใช้เครื่องโรงเรียน
 *   คำตอบโจทย์ อยู่ใน localStorage ปิดแล้วกลับมาทำต่อได้ ลบเมื่อส่งแล้ว ออกจากระบบ หรือเปลี่ยนบัญชี
 */

export type Photo = { name: string; url: string };
export type Draft = {
  /** อีเมลของบัญชีที่ล็อกอิน */
  email: string;
  values: Values;
  consents: Record<string, boolean>;
  photo?: Photo;
  savedPhoto?: boolean;
  docs?: Record<string, File>;
  savedDocs?: string[];
  /** มีคำตอบที่แก้แล้วแต่ยังไม่ได้ส่ง */
  edited: boolean;
  /** ฉบับในชีตที่คำตอบชุดนี้แก้ต่อมา ถ้ายังไม่เคยส่งจะไม่มี */
  submitted?: { id: string; at: string };
};

const KEY = "camp-draft";
const ANSWERS_KEY = "camp-answers";
const ANSWER_IDS = steps.filter((s) => !s.personal).flatMap((s) => s.fields.map((f) => f.id));
const EMPTY: Draft = { email: "", values: {}, consents: {}, edited: false };

let state = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

const filled = (v?: Values) => Object.values(v ?? {}).some(Boolean);

export const serverDraft = () => EMPTY;

export const unsent = (d: Draft) => d.edited && filled(d.values);

export function getDraft() {
  if (!loaded) {
    loaded = true;
    try {
      // ร่างจากเว็บรุ่นก่อนมี done แทน edited
      const stored = JSON.parse(sessionStorage.getItem(KEY) ?? "{}") as Partial<Draft> & { done?: boolean };
      state = { ...EMPTY, ...stored, edited: stored.edited ?? (!stored.done && filled(stored.values)) };
      const kept = JSON.parse(localStorage.getItem(ANSWERS_KEY) ?? "null") as Pick<Draft, "email" | "values"> | null;
      if (kept && filled(kept.values) && (!state.email || state.email === kept.email))
        state = { ...state, email: kept.email, values: { ...kept.values, ...state.values }, edited: true };
    } catch {
      // เบราว์เซอร์ไม่ให้ใช้ storage ก็กรอกต่อได้ แค่รีเฟรชแล้วหาย
    }
  }
  return state;
}

/** คืนค่า false เมื่อเบราว์เซอร์ไม่ให้เก็บร่าง */
export function setDraft(patch: Partial<Draft>) {
  state = { ...getDraft(), ...patch };
  let stored = true;
  try {
    // รูปอยู่ในหน่วยความจำเท่านั้น เก็บลง storage ไม่ได้
    sessionStorage.setItem(KEY, JSON.stringify({ ...state, photo: undefined, docs: undefined }));
    const answers = Object.fromEntries(ANSWER_IDS.filter((id) => state.values[id]).map((id) => [id, state.values[id]]));
    if (!state.edited || !Object.keys(answers).length) localStorage.removeItem(ANSWERS_KEY);
    else localStorage.setItem(ANSWERS_KEY, JSON.stringify({ email: state.email, values: answers }));
  } catch {
    stored = false;
  }
  listeners.forEach((l) => l());
  return stored;
}

export function clearDraft() {
  if (state.photo) URL.revokeObjectURL(state.photo.url);
  setDraft({ ...EMPTY, photo: undefined, savedPhoto: undefined, docs: undefined, savedDocs: undefined, submitted: undefined });
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/*
 * ที่จำข้อมูลหลังบ้านไว้ในหน่วยความจำของแท็บ เพราะ Google Sheet ตอบครั้งละ 2-3 วินาที
 * เปิดหน้าเดิมซ้ำจะเห็นของเดิมทันที แล้วค่อยดึงของใหม่มาแทนเบื้องหลัง
 * มีข้อมูลส่วนตัวของน้อง จึงห้ามเก็บลง localStorage หรือ sessionStorage
 */
export type Entry<T> = { data?: T; at: number; busy: boolean; error?: string };

export class ApiError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

export const EMPTY: Entry<never> = { at: 0, busy: false };
const store = new Map<string, Entry<unknown>>();
const versions = new Map<string, number>();
const jobs = new Map<string, Promise<void>>();
const listeners = new Set<() => void>();
let epoch = 0;

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export const read = <T,>(key: string) => (store.get(key) ?? EMPTY) as Entry<T>;
const version = (key: string) => versions.get(key) ?? 0;

function set(key: string, patch: Partial<Entry<unknown>>) {
  store.set(key, { ...read(key), ...patch });
  listeners.forEach((l) => l());
}

/** แก้ข้อมูลที่จำไว้หลังบันทึกสำเร็จ คำขอที่ออกไปก่อนหน้าจะไม่เอาของเก่ามาทับ */
export function update<T>(key: string, change: (old: T | undefined) => T | undefined) {
  versions.set(key, version(key) + 1);
  const data = change(read<T>(key).data);
  if (data !== undefined) set(key, { data, at: Date.now(), error: undefined });
}

/** ให้ดึงใหม่ในครั้งต่อไป แต่ยังแสดงของเดิมไปก่อน */
export function expire(key: string) {
  versions.set(key, version(key) + 1);
  if (store.has(key)) set(key, { at: 0 });
}

export function clearAdminCache() {
  epoch++;
  store.clear();
  jobs.clear();
  listeners.forEach((l) => l());
}

export function load<T>(key: string, loader: () => Promise<T>, maxAge = 0): Promise<void> {
  const running = jobs.get(key);
  if (running) return running;
  const now = read<T>(key);
  if (now.data !== undefined && !now.error && Date.now() - now.at < maxAge) return Promise.resolve();

  const born = epoch;
  const job = (async () => {
    set(key, { busy: true });
    try {
      let data: T;
      let started: number;
      do {
        started = version(key);
        data = await loader();
      } while (born === epoch && started !== version(key));
      if (born === epoch) set(key, { data, at: Date.now(), busy: false, error: undefined });
    } catch (e) {
      if (born !== epoch) return;
      const status = e instanceof ApiError ? e.status : 0;
      const denied = status === 401 || status === 403 || status === 404;
      set(key, { busy: false, error: e instanceof Error ? e.message : "โหลดข้อมูลไม่สำเร็จ", ...(denied && { data: undefined }) });
      // หมดเวลาเข้าสู่ระบบ ให้ทั้งหน้ากลับไปชวนล็อกอินใหม่
      if (status === 401 && key !== "session") set("session", { data: { user: null, isMock: false }, at: 0 });
    } finally {
      if (born === epoch) jobs.delete(key);
    }
  })();
  jobs.set(key, job);
  return job;
}

/* จำแค่ว่าเครื่องนี้เคยเข้าหลังบ้านได้ ไว้แสดงปุ่มในเมนูหน้าแรก สิทธิ์จริงเซิร์ฟเวอร์ตรวจทุกครั้ง */
const HINT = "camp-staff";
export function rememberStaff(yes: boolean) {
  try {
    if (yes) localStorage.setItem(HINT, "1");
    else localStorage.removeItem(HINT);
  } catch {}
}
export function wasStaff() {
  try {
    return localStorage.getItem(HINT) === "1";
  } catch {
    return false;
  }
}

import { consents, display, isVisible, steps, validate, type Values } from "@/form";
import type { ApplyResult, ApplyRules } from "./apply";
import type { User } from "./auth";

/*
 * ส่งใบสมัครไปที่ Apps Script ที่ผูกกับ Google Sheet (apps-script/Code.gs)
 * ต้องตั้งค่า APPS_SCRIPT_URL และ APPS_SCRIPT_SECRET (ดู .env.example)
 * ใช้ได้เฉพาะใน Route Handler รหัสลับห้ามไปถึงเบราว์เซอร์
 */

const MAX_PHOTO_BYTES = 3 * 1024 * 1024;

export const sheetReady = () => Boolean(process.env.APPS_SCRIPT_URL && process.env.APPS_SCRIPT_SECRET);

export class SheetError extends Error {
  constructor(readonly code: string) {
    super(`Apps Script: ${code}`);
  }
}

type Reply = { ok: boolean; error?: string; [k: string]: unknown };

export async function call(body: object): Promise<Reply> {
  // Apps Script ตอบ POST ด้วยการ redirect ไปหน้าผลลัพธ์ fetch ตามไปให้เอง
  const res = await fetch(process.env.APPS_SCRIPT_URL!, {
    method: "POST",
    headers: { "content-type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ ...body, secret: process.env.APPS_SCRIPT_SECRET }),
    redirect: "follow",
    cache: "no-store",
    signal: AbortSignal.timeout(60_000),
  });
  const text = await res.text();
  let reply: Reply;
  try {
    reply = JSON.parse(text);
  } catch {
    throw new Error(`Apps Script ตอบไม่ใช่ JSON (HTTP ${res.status}) ตรวจว่า deploy เป็น Web app ที่ทุกคนเข้าถึงได้`);
  }
  if (!reply.ok) throw new SheetError(String(reply.error));
  return reply;
}

export type Status = ApplyRules & ({ submitted: false } | { submitted: true; id: string; at: string });

const rules = (r: Reply): ApplyRules => ({
  open: r.open !== false,
  closeAt: String(r.closeAt ?? ""),
  canEdit: r.canEdit !== false,
  result: (r.result as ApplyResult | null | undefined) ?? null,
});

export async function status(user: User): Promise<Status> {
  const r = await call({ action: "status", email: user.email });
  return { ...rules(r), ...(r.submitted ? { submitted: true, id: String(r.id), at: String(r.at) } : { submitted: false }) };
}

export type Problem = { field: string; message: string };

/** ตรวจซ้ำฝั่งเซิร์ฟเวอร์ ไม่เชื่อข้อมูลจากเบราว์เซอร์ แล้วแปลงเป็นแถวสำหรับชีต */
export function prepare(input: unknown): { problem: Problem } | { payload: object } {
  const body = (input ?? {}) as { values?: unknown; consents?: unknown; photo?: unknown; keepPhoto?: unknown; base?: unknown };
  const raw = (body.values && typeof body.values === "object" ? body.values : {}) as Record<string, unknown>;
  const given = (body.consents && typeof body.consents === "object" ? body.consents : {}) as Record<string, unknown>;

  const values: Values = {};
  for (const s of steps) for (const f of s.fields) {
    const v = raw[f.id];
    values[f.id] = typeof v === "string" ? v.trim().slice(0, f.maxLength ?? 500) : "";
  }

  const photo = typeof body.photo === "string" ? body.photo : "";
  const fields: { label: string; value: string; sensitive: boolean }[] = [];
  let keepPhoto: string | undefined;
  let photoField: { label: string; data: string } | undefined;

  for (const s of steps) for (const f of s.fields) {
    if (f.type === "photo") {
      const message = validate(f, values, photo || body.keepPhoto === true ? "photo" : "");
      if (message) return { problem: { field: f.id, message } };
      if (body.keepPhoto === true) keepPhoto = f.label;
      if (photo) {
        const bytes = Buffer.from(photo, "base64");
        const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
        if (!jpeg || bytes.length > MAX_PHOTO_BYTES) return { problem: { field: f.id, message: "รูปนี้ใช้ไม่ได้ ลองเลือกรูปอื่น" } };
        keepPhoto = undefined;
        photoField = { label: f.label, data: bytes.toString("base64") };
      }
      continue;
    }
    const message = validate(f, values) || (f.type === "birthdate" && !/^\d{1,2}\/\d{1,2}\/25\d{2}$/.test(values[f.id]) ? f.missing : "");
    if (message) return { problem: { field: f.id, message } };
    // ช่องที่ซ่อนอยู่ส่งค่าว่าง ส่งฉบับแก้ไขแล้วคำตอบเก่าจะถูกล้าง เบอร์โทรเก็บเป็นตัวเลขล้วน
    const shown = isVisible(f, values) ? values[f.id] : "";
    const value = f.type === "tel" ? shown.replace(/[\s-]/g, "") : shown;
    if (value && f.options && !f.options.includes(value)) return { problem: { field: f.id, message: f.missing } };
    fields.push({ label: f.label, value: display(f, value), sensitive: !!f.sensitive });
  }

  for (const c of consents) if (!c.optional && given[c.id] !== true) return { problem: { field: c.id, message: "ต้องยินยอมข้อนี้ก่อนส่ง" } };

  return {
    payload: {
      fields,
      photo: photoField,
      keepPhoto,
      base: typeof body.base === "string" ? body.base : undefined,
      consents: consents.map((c) => ({ label: c.short, given: given[c.id] === true })),
    },
  };
}

export async function submit(user: User, payload: object) {
  const r = await call({ action: "submit", email: user.email, name: user.name, ...payload });
  return { id: String(r.id), at: String(r.at), updated: !!r.updated };
}

export async function answer(user: User, decision: "confirmed" | "declined") {
  const r = await call({ action: "confirm", email: user.email, answer: decision });
  return { result: r.result as ApplyResult };
}

export async function recordLogin(user: User) {
  await call({ action: "login", user });
}

export async function savedAnswers(user: User) {
  const r = await call({ action: "answers", email: user.email });
  return r.row as Record<string, string>;
}

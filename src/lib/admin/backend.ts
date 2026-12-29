import { connection, type NextRequest } from "next/server";
import { readSession, type User } from "@/lib/auth";
import { call, SheetError, sheetReady } from "@/lib/sheet";
import { columnOf, summaryFields } from "./fields";
import { toRecord, withDuplicates, type Row } from "./records";

const PROBLEMS: Record<string, [number, string]> = {
  signed_out: [401, "กรุณาเข้าสู่ระบบก่อน"],
  no_permission: [403, "บัญชีนี้ไม่มีสิทธิ์ทำรายการนี้"],
  own_role: [403, "เปลี่ยนบทบาทของตัวเองไม่ได้"],
  owner_role: [403, "บัญชีนี้ถูกกำหนดเป็น admin ไว้ใน ADMIN_EMAILS เปลี่ยนจากหน้านี้ไม่ได้"],
  not_found: [404, "ไม่พบข้อมูลที่ต้องการ"],
  no_photo: [404, "ไม่พบไฟล์รูปของใบสมัครนี้"],
  no_file: [404, "ไม่พบไฟล์เอกสารของใบสมัครนี้"],
  bad_request: [400, "ข้อมูลที่ส่งมาไม่ถูกต้อง"],
  waitlist_empty: [409, "ไม่มีตัวสำรองเหลืออยู่"],
  deadline_required: [409, "เลยวันหมดเขตยืนยันสิทธิ์แล้ว กำหนดวันยืนยันสิทธิ์ใหม่ให้ตัวสำรองคนนี้ก่อน"],
  still_open: [409, "ยังเปิดรับสมัครอยู่ ปิดรับสมัครในหน้าตั้งค่าค่ายก่อนตัดสินผล เพื่อไม่ให้น้องแก้คำตอบหลังตัดสินไปแล้ว"],
  accept_late: [409, "เลยวันหมดเขตยืนยันสิทธิ์แล้ว น้องจะกดยืนยันไม่ได้ ขยายวันในหน้าตั้งค่าค่ายก่อน หรือใช้ปุ่มเรียกตัวสำรองที่กำหนดวันแยกได้"],
  review_changed: [409, "มีคนอื่นแก้คะแนนหรือความเห็นนี้ไปแล้ว คัดลอกข้อความของคุณไว้ แล้วรีเฟรชเพื่อดูฉบับล่าสุด"],
  deadline_past: [400, "วันยืนยันสิทธิ์ต้องไม่เป็นวันที่ผ่านไปแล้ว"],
  not_ready: [503, "ยังไม่ได้ตั้งค่า APPS_SCRIPT_URL และ APPS_SCRIPT_SECRET"],
  unknown_action: [502, "Apps Script ยังเป็นเวอร์ชันเก่า วางโค้ดล่าสุดแล้ว Deploy เป็น New version"],
};

export class AdminError extends Error {
  constructor(readonly status: number, message: string, readonly fields?: Record<string, string>) {
    super(message);
  }
}

export const refuse = (code: keyof typeof PROBLEMS) => new SheetError(code);

const headers = { "cache-control": "private, no-store" };

export const owners = () =>
  (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);

export type Ask = <T>(action: string, body?: object) => Promise<T>;

export async function admin(req: NextRequest, run: (ask: Ask, user: User) => Promise<Response | object | null>) {
  await connection();
  try {
    const user = readSession(req);
    if (!user) throw refuse("signed_out");
    if (!sheetReady()) throw refuse("not_ready");
    const ask: Ask = async <T,>(action: string, body: object = {}) =>
      (await call({ ...body, action: `admin.${action}`, actor: user, owners: owners() })) as T;
    const out = await run(ask, user);
    return out instanceof Response ? out : Response.json(out, { headers });
  } catch (e) {
    if (e instanceof AdminError) return Response.json({ error: e.message, fields: e.fields }, { status: e.status, headers });
    const known = e instanceof SheetError ? PROBLEMS[e.code] : undefined;
    if (known) return Response.json({ error: known[1], code: (e as SheetError).code }, { status: known[0], headers });
    console.error("admin", req.method, req.nextUrl.pathname, e);
    return Response.json({ error: "ติดต่อ Google Sheet ไม่สำเร็จ ลองใหม่อีกครั้ง" }, { status: 502, headers });
  }
}

export async function readBody(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) throw refuse("bad_request");
  return body as Record<string, unknown>;
}

const columns = summaryFields.map(columnOf);

export async function listAll(ask: Ask) {
  const { rows } = await ask<{ rows: Row[] }>("list", { columns });
  return withDuplicates(rows.map(toRecord));
}

export async function listDeleted(ask: Ask) {
  const { rows } = await ask<{ rows: Row[] }>("deleted", { columns });
  return rows.map(toRecord);
}

export const getOne = (ask: Ask, id: string) => ask<{ row: Row; peers: Row[] }>("get", { id, columns });

export const isDate = (value: unknown): value is string =>
  typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().startsWith(value);

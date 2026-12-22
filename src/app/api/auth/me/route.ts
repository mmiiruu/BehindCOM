import { connection, type NextRequest } from "next/server";
import { configured, readSession } from "@/lib/auth";

/** หน้าสมัครถามว่าล็อกอินอยู่ไหม ตอบแค่ชื่อกับอีเมล */
export async function GET(req: NextRequest) {
  // ห้าม build เป็นไฟล์คงที่ ต้องอ่านค่าตั้งและคุกกี้ทุกครั้งที่มีคนถาม
  await connection();
  const mode = configured() ? "google" : "sample";
  return Response.json({ mode, user: mode === "google" ? readSession(req) : null }, { headers: { "cache-control": "no-store" } });
}

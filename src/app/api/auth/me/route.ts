import { connection, type NextRequest } from "next/server";
import { owners } from "@/lib/admin/backend";
import { configured, readSession } from "@/lib/auth";

/** หน้าสมัครถามว่าล็อกอินอยู่ไหม ตอบชื่อ อีเมล และเป็นเจ้าของระบบหรือไม่ */
export async function GET(req: NextRequest) {
  // ห้าม build เป็นไฟล์คงที่ ต้องอ่านค่าตั้งและคุกกี้ทุกครั้งที่มีคนถาม
  await connection();
  const mode = configured() ? "google" : "sample";
  const user = mode === "google" ? readSession(req) : null;
  // staff = อยู่ใน ADMIN_EMAILS ใช้แค่แสดงปุ่มหลังบ้านในเมนู ไม่ถามชีตเพราะช้า
  return Response.json({ mode, user, staff: !!user && owners().includes(user.email) }, { headers: { "cache-control": "no-store" } });
}

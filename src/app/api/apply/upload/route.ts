import type { NextRequest } from "next/server";
import { readSession } from "@/lib/auth";
import { SheetError, sheetReady, uploadPart } from "@/lib/sheet";
import { MAX_PARTS, PART_CHARS } from "@/lib/upload";

const json = (body: object, init = 200) => Response.json(body, { status: init, headers: { "cache-control": "no-store" } });

/** รับไฟล์เอกสารขนาดใหญ่ทีละส่วน เพราะ Vercel รับคำขอละไม่เกิน 4.5 MB ประกอบเป็นไฟล์เดียวตอนส่งใบสมัคร */
export async function POST(req: NextRequest) {
  const user = readSession(req);
  if (!user) return json({ error: "signed_out" }, 401);
  if (!sheetReady()) return json({ error: "closed" }, 503);
  if (Number(req.headers.get("content-length") ?? 0) > 4_000_000) return json({ error: "too_large" }, 413);

  const { id, index, data } = ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  const valid =
    typeof id === "string" && /^[\w-]{16,40}$/.test(id) &&
    Number.isInteger(index) && Number(index) >= 0 && Number(index) < MAX_PARTS &&
    typeof data === "string" && data.length > 0 && data.length <= PART_CHARS && data.length % 4 === 0 && /^[A-Za-z0-9+/]+={0,2}$/.test(data);
  if (!valid) return json({ error: "bad_request" }, 400);

  try {
    await uploadPart(user, id, Number(index), data);
    return json({ ok: true });
  } catch (e) {
    if (e instanceof SheetError && e.code === "closed") return json({ error: "closed" }, 403);
    if (e instanceof SheetError && e.code === "locked") return json({ error: "locked" }, 409);
    console.error("apply upload", e);
    return json({ error: "unavailable" }, 502);
  }
}

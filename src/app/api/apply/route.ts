import { connection, type NextRequest } from "next/server";
import { readSession } from "@/lib/auth";
import { prepare, SheetError, sheetReady, status, submit } from "@/lib/sheet";

const json = (body: object, init = 200) => Response.json(body, { status: init, headers: { "cache-control": "no-store" } });

/** น้องส่งใบสมัครไปแล้วหรือยัง */
export async function GET(req: NextRequest) {
  await connection();
  const user = readSession(req);
  if (!user) return json({ error: "signed_out" }, 401);
  if (!sheetReady()) return json({ ready: false, submitted: false });
  try {
    return json({ ready: true, ...(await status(user)) });
  } catch (e) {
    console.error("apply status", e);
    return json({ error: "unavailable" }, 502);
  }
}

/** ส่งใบสมัคร ส่งซ้ำได้ ฉบับใหม่แทนฉบับเดิม */
export async function POST(req: NextRequest) {
  // อีเมลมาจากคุกกี้ล็อกอินเท่านั้น ไม่รับจากข้อมูลที่ส่งมา
  const user = readSession(req);
  if (!user) return json({ error: "signed_out" }, 401);
  if (!sheetReady()) return json({ error: "closed" }, 503);
  if (Number(req.headers.get("content-length") ?? 0) > 4_000_000) return json({ error: "too_large" }, 413);

  let input: unknown;
  try {
    input = await req.json();
  } catch {
    return json({ error: "bad_request" }, 400);
  }
  const checked = prepare(input);
  if ("problem" in checked) return json({ error: "invalid", ...checked.problem }, 422);

  try {
    return json(await submit(user, checked.payload));
  } catch (e) {
    if (e instanceof SheetError && e.code === "closed") return json({ error: "closed" }, 403);
    if (e instanceof SheetError && e.code === "locked") return json({ error: "locked" }, 409);
    if (e instanceof SheetError && (e.code === "stale" || e.code === "photo_missing" || e.code === "file_missing" || e.code === "file_bad")) return json({ error: e.code }, 409);
    console.error("apply submit", e);
    return json({ error: "unavailable" }, 502);
  }
}

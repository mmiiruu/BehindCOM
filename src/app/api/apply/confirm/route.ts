import type { NextRequest } from "next/server";
import { readSession } from "@/lib/auth";
import { answer, SheetError, sheetReady } from "@/lib/sheet";

const json = (body: object, init = 200) => Response.json(body, { status: init, headers: { "cache-control": "no-store" } });

const REFUSED = ["not_found", "not_accepted", "already_declined", "confirm_closed"];

export async function POST(req: NextRequest) {
  const user = readSession(req);
  if (!user) return json({ error: "signed_out" }, 401);
  if (!sheetReady()) return json({ error: "unavailable" }, 503);

  const body = (await req.json().catch(() => null)) as { answer?: unknown } | null;
  if (body?.answer !== "confirmed" && body?.answer !== "declined") return json({ error: "bad_request" }, 400);

  try {
    return json(await answer(user, body.answer));
  } catch (e) {
    if (e instanceof SheetError && REFUSED.includes(e.code)) return json({ error: e.code }, 409);
    console.error("apply confirm", e);
    return json({ error: "unavailable" }, 502);
  }
}

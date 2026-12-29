import type { NextRequest } from "next/server";
import { readSession } from "@/lib/auth";
import { savePdpaConsent } from "@/lib/pdpa";
import { SheetError, sheetReady } from "@/lib/sheet";

const json = (body: object, init = 200) =>
  Response.json(body, { status: init, headers: { "cache-control": "private, no-store" } });

export async function POST(req: NextRequest) {
  const user = readSession(req);
  if (!user) return json({ error: "signed_out" }, 401);
  if (!sheetReady()) return json({ error: "unavailable" }, 503);

  const body = (await req.json().catch(() => null)) as {
    accepted?: unknown;
    consent_version?: unknown;
  } | null;

  if (!body || typeof body.accepted !== "boolean") {
    return json({ error: "bad_request", message: "ต้องระบุ accepted เป็น boolean" }, 400);
  }
  if (body.consent_version !== undefined && typeof body.consent_version !== "string") {
    return json({ error: "bad_request", message: "consent_version ไม่ถูกต้อง" }, 400);
  }

  try {
    const status = await savePdpaConsent(user, {
      accepted: body.accepted,
      consent_version: body.consent_version,
      user_agent: req.headers.get("user-agent") ?? "",
    });
    return json(status);
  } catch (e) {
    if (e instanceof SheetError && e.code === "bad_request") return json({ error: e.code }, 400);
    console.error("pdpa consent", e);
    return json({ error: "unavailable" }, 502);
  }
}

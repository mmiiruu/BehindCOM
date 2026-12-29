import { connection, type NextRequest } from "next/server";
import { readSession } from "@/lib/auth";
import { getPdpaStatus } from "@/lib/pdpa";
import { sheetReady } from "@/lib/sheet";

const json = (body: object, init = 200) =>
  Response.json(body, { status: init, headers: { "cache-control": "private, no-store" } });

export async function GET(req: NextRequest) {
  await connection();
  const user = readSession(req);
  if (!user) return json({ error: "signed_out" }, 401);
  if (!sheetReady()) return json({ error: "unavailable" }, 503);

  try {
    return json(await getPdpaStatus(user));
  } catch (e) {
    console.error("pdpa status", e);
    return json({ error: "unavailable" }, 502);
  }
}

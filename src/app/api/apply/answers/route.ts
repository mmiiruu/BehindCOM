import { connection, type NextRequest } from "next/server";
import { toRecord } from "@/lib/admin/records";
import { readSession } from "@/lib/auth";
import { savedAnswers, SheetError, sheetReady } from "@/lib/sheet";

const json = (body: object, init = 200) => Response.json(body, { status: init, headers: { "cache-control": "private, no-store" } });

export async function GET(req: NextRequest) {
  await connection();
  const user = readSession(req);
  if (!user) return json({ error: "signed_out" }, 401);
  if (!sheetReady()) return json({ error: "unavailable" }, 503);
  try {
    const { id, updatedAt, values, consents, photoUrl, files } = toRecord(await savedAnswers(user));
    return json({ id, at: updatedAt, values, consents, hasPhoto: Boolean(photoUrl), files });
  } catch (e) {
    if (e instanceof SheetError && ["not_found", "closed", "locked"].includes(e.code)) return json({ error: e.code }, 409);
    console.error("apply answers", e);
    return json({ error: "unavailable" }, 502);
  }
}

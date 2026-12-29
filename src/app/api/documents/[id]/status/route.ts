import type { NextRequest } from "next/server";
import { readSession } from "@/lib/auth";
import {
  DOCUMENT_STATUS_VALUES,
  updateDocumentStatus,
  type DocumentStatus,
} from "@/lib/documents";
import { SheetError, sheetReady } from "@/lib/sheet";

const json = (body: object, init = 200) =>
  Response.json(body, { status: init, headers: { "cache-control": "private, no-store" } });

const ERROR_STATUS: Record<string, number> = {
  not_found: 404,
  no_permission: 403,
  bad_request: 400,
};

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const user = readSession(req);
  if (!user) return json({ error: "signed_out" }, 401);
  if (!sheetReady()) return json({ error: "unavailable" }, 503);

  const { id } = await context.params;
  if (!id) return json({ error: "bad_request" }, 400);

  const body = (await req.json().catch(() => null)) as {
    status?: unknown;
    note?: unknown;
  } | null;

  if (
    !body ||
    typeof body.status !== "string" ||
    !DOCUMENT_STATUS_VALUES.includes(body.status as DocumentStatus)
  ) {
    return json({ error: "bad_request", message: "สถานะเอกสารไม่ถูกต้อง" }, 400);
  }
  if (body.note !== undefined && typeof body.note !== "string") {
    return json({ error: "bad_request" }, 400);
  }

  try {
    const document = await updateDocumentStatus(user, id, {
      status: body.status as DocumentStatus,
      note: body.note?.slice(0, 500),
    });
    return json({ document });
  } catch (e) {
    if (e instanceof SheetError && e.code in ERROR_STATUS) {
      return json({ error: e.code }, ERROR_STATUS[e.code]);
    }
    console.error("documents status", e);
    return json({ error: "unavailable" }, 502);
  }
}

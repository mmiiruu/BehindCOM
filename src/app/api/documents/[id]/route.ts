import { connection, type NextRequest } from "next/server";
import { readSession } from "@/lib/auth";
import { getDocument, getDocumentFile } from "@/lib/documents";
import { SheetError, sheetReady } from "@/lib/sheet";

const json = (body: object, init = 200) =>
  Response.json(body, { status: init, headers: { "cache-control": "private, no-store" } });

const ERROR_STATUS: Record<string, number> = {
  not_found: 404,
  no_permission: 403,
  bad_request: 400,
};

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  await connection();
  const user = readSession(req);
  if (!user) return json({ error: "signed_out" }, 401);
  if (!sheetReady()) return json({ error: "unavailable" }, 503);

  const { id } = await context.params;
  if (!id) return json({ error: "bad_request" }, 400);

  const download = req.nextUrl.searchParams.get("download") === "1";

  try {
    if (download) {
      const file = await getDocumentFile(user, id);
      const bytes = Buffer.from(file.data_base64, "base64");
      const safeName = file.file_name.replace(/["\r\n]/g, "_");
      return new Response(bytes, {
        status: 200,
        headers: {
          "content-type": file.mime_type,
          "content-disposition": `inline; filename*=UTF-8''${encodeURIComponent(safeName)}`,
          "cache-control": "private, no-store",
        },
      });
    }
    const document = await getDocument(user, id);
    return json({ document });
  } catch (e) {
    if (e instanceof SheetError && e.code in ERROR_STATUS) {
      return json({ error: e.code }, ERROR_STATUS[e.code]);
    }
    console.error("documents get", e);
    return json({ error: "unavailable" }, 502);
  }
}

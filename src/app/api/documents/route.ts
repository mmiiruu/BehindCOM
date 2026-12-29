import { connection, type NextRequest } from "next/server";
import { readSession } from "@/lib/auth";
import {
  DOCUMENT_MAX_BYTES,
  listDocuments,
  uploadDocument,
  validateDocumentUpload,
} from "@/lib/documents";
import { SheetError, sheetReady } from "@/lib/sheet";

const json = (body: object, init = 200) =>
  Response.json(body, { status: init, headers: { "cache-control": "private, no-store" } });

const ERROR_STATUS: Record<string, number> = {
  not_found: 404,
  not_accepted: 403,
  not_confirmed: 403,
  no_permission: 403,
  bad_request: 400,
};

export async function GET(req: NextRequest) {
  await connection();
  const user = readSession(req);
  if (!user) return json({ error: "signed_out" }, 401);
  if (!sheetReady()) return json({ error: "unavailable" }, 503);

  const application_id = req.nextUrl.searchParams.get("applicationId") ?? "";
  const status = req.nextUrl.searchParams.get("status") ?? "";

  try {
    return json(await listDocuments(user, { application_id, status }));
  } catch (e) {
    if (e instanceof SheetError && e.code in ERROR_STATUS) {
      return json({ error: e.code }, ERROR_STATUS[e.code]);
    }
    console.error("documents list", e);
    return json({ error: "unavailable" }, 502);
  }
}

export async function POST(req: NextRequest) {
  const user = readSession(req);
  if (!user) return json({ error: "signed_out" }, 401);
  if (!sheetReady()) return json({ error: "unavailable" }, 503);

  const contentLength = Number(req.headers.get("content-length") ?? 0);
  if (contentLength > DOCUMENT_MAX_BYTES + 1024 * 1024) {
    return json({ error: "too_large", message: "ไฟล์มีขนาดเกิน 10 MB" }, 413);
  }

  let docType = "";
  let fileName = "";
  let mimeType = "";
  let sizeBytes = 0;
  let dataBase64 = "";

  const contentType = req.headers.get("content-type") ?? "";
  if (contentType.includes("multipart/form-data")) {
    const form = await req.formData().catch(() => null);
    if (!form) return json({ error: "bad_request" }, 400);
    const file = form.get("file");
    const rawDocType = form.get("docType") ?? form.get("doc_type");
    if (!(file instanceof File) || typeof rawDocType !== "string" || !rawDocType.trim()) {
      return json({ error: "bad_request", message: "กรุณาแนบไฟล์และระบุประเภทเอกสาร" }, 400);
    }
    docType = rawDocType.trim().slice(0, 100);
    fileName = file.name;
    mimeType = file.type;
    sizeBytes = file.size;
    const problem = validateDocumentUpload({ name: fileName, type: mimeType, size: sizeBytes });
    if (problem) return json({ error: "invalid_file", message: problem }, 422);
    const buf = Buffer.from(await file.arrayBuffer());
    dataBase64 = buf.toString("base64");
  } else {
    const body = (await req.json().catch(() => null)) as {
      doc_type?: unknown;
      docType?: unknown;
      file_name?: unknown;
      fileName?: unknown;
      mime_type?: unknown;
      mimeType?: unknown;
      data_base64?: unknown;
      dataBase64?: unknown;
    } | null;
    if (!body) return json({ error: "bad_request" }, 400);
    const rawDocType = body.doc_type ?? body.docType;
    const rawFileName = body.file_name ?? body.fileName;
    const rawMimeType = body.mime_type ?? body.mimeType;
    const rawBase64 = body.data_base64 ?? body.dataBase64;
    if (
      typeof rawDocType !== "string" ||
      !rawDocType.trim() ||
      typeof rawFileName !== "string" ||
      typeof rawMimeType !== "string" ||
      typeof rawBase64 !== "string" ||
      !rawBase64
    ) {
      return json({ error: "bad_request", message: "ข้อมูลไฟล์ไม่ครบถ้วน" }, 400);
    }
    docType = rawDocType.trim().slice(0, 100);
    fileName = rawFileName.trim();
    mimeType = rawMimeType.trim();
    const buf = Buffer.from(rawBase64, "base64");
    sizeBytes = buf.length;
    const problem = validateDocumentUpload({ name: fileName, type: mimeType, size: sizeBytes });
    if (problem) return json({ error: "invalid_file", message: problem }, 422);
    dataBase64 = buf.toString("base64");
  }

  try {
    const document = await uploadDocument(user, {
      doc_type: docType,
      file_name: fileName,
      mime_type: mimeType,
      size_bytes: sizeBytes,
      data_base64: dataBase64,
    });
    return json({ document }, 201);
  } catch (e) {
    if (e instanceof SheetError && e.code in ERROR_STATUS) {
      return json({ error: e.code }, ERROR_STATUS[e.code]);
    }
    console.error("documents upload", e);
    return json({ error: "unavailable" }, 502);
  }
}

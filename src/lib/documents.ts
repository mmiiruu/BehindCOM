import { owners } from "./admin/backend";
import type { User } from "./auth";
import { call } from "./sheet";

export const DOCUMENT_MAX_BYTES = 10 * 1024 * 1024; // 10 MB

export const ALLOWED_DOCUMENT_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type DocumentStatus = "pending" | "approved" | "needs_revision";

export const DOCUMENT_STATUS_VALUES: DocumentStatus[] = [
  "pending",
  "approved",
  "needs_revision",
];

export type ApplicantDocument = {
  id: string;
  application_id: string;
  email: string;
  doc_type: string;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  status: DocumentStatus;
  note: string;
  uploaded_at: string;
  reviewed_at: string;
  reviewed_by: string;
};

export function validateDocumentUpload(file: {
  name: string;
  type: string;
  size: number;
}): string | null {
  if (!file.name.trim()) return "กรุณาระบุชื่อไฟล์เอกสาร";
  if (file.size <= 0) return "ไฟล์เอกสารว่างเปล่า";
  if (file.size > DOCUMENT_MAX_BYTES) return "ไฟล์เอกสารต้องมีขนาดไม่เกิน 10 MB";
  if (!ALLOWED_DOCUMENT_TYPES.includes(file.type as (typeof ALLOWED_DOCUMENT_TYPES)[number])) {
    return "รองรับเฉพาะไฟล์ PDF, JPG, PNG หรือ WebP เท่านั้น";
  }
  return null;
}

export async function uploadDocument(
  user: User,
  input: {
    doc_type: string;
    file_name: string;
    mime_type: string;
    size_bytes: number;
    data_base64: string;
  },
): Promise<ApplicantDocument> {
  const r = await call({
    action: "documents.upload",
    actor: user,
    owners: owners(),
    ...input,
  });
  return r.document as ApplicantDocument;
}

export async function listDocuments(
  user: User,
  filter?: { application_id?: string; status?: string },
): Promise<{ documents: ApplicantDocument[]; scope: "self" | "staff" }> {
  const r = await call({
    action: "documents.list",
    actor: user,
    owners: owners(),
    application_id: filter?.application_id ?? "",
    status: filter?.status ?? "",
  });
  return {
    documents: (r.documents as ApplicantDocument[]) ?? [],
    scope: r.scope === "staff" ? "staff" : "self",
  };
}

export async function getDocument(user: User, id: string): Promise<ApplicantDocument> {
  const r = await call({
    action: "documents.get",
    actor: user,
    owners: owners(),
    id,
  });
  return r.document as ApplicantDocument;
}

export async function getDocumentFile(
  user: User,
  id: string,
): Promise<{ file_name: string; mime_type: string; data_base64: string }> {
  const r = await call({
    action: "documents.file",
    actor: user,
    owners: owners(),
    id,
  });
  return {
    file_name: String(r.file_name ?? "document"),
    mime_type: String(r.mime_type ?? "application/octet-stream"),
    data_base64: String(r.data_base64 ?? ""),
  };
}

export async function updateDocumentStatus(
  user: User,
  id: string,
  input: { status: DocumentStatus; note?: string },
): Promise<ApplicantDocument> {
  const r = await call({
    action: "documents.status",
    actor: user,
    owners: owners(),
    id,
    status: input.status,
    note: input.note ?? "",
  });
  return r.document as ApplicantDocument;
}

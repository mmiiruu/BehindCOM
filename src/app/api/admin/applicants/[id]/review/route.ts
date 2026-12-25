import type { NextRequest } from "next/server";
import { admin, AdminError, readBody, refuse } from "@/lib/admin/backend";
import { toRecord, type Row } from "@/lib/admin/records";

const MAX_NOTES = 5000;

export const PATCH = (req: NextRequest, { params }: { params: Promise<{ id: string }> }) =>
  admin(req, async (ask) => {
    const { id } = await params;
    const { score, reviewerNotes, base } = await readBody(req);
    const patch: { score?: number | null; notes?: string; baseScore?: string; baseNotes?: string } = {};
    if (score !== undefined) {
      if (score !== null && (typeof score !== "number" || !(score >= 0 && score <= 100))) throw new AdminError(400, "คะแนนต้องอยู่ระหว่าง 0 ถึง 100");
      patch.score = score;
    }
    if (reviewerNotes !== undefined) {
      if (typeof reviewerNotes !== "string") throw refuse("bad_request");
      if (reviewerNotes.length > MAX_NOTES) throw new AdminError(400, `ความเห็นยาวเกิน ${MAX_NOTES} ตัวอักษร`);
      patch.notes = reviewerNotes.trim();
    }
    if (base && typeof base === "object") {
      const old = base as { score?: unknown; reviewerNotes?: unknown };
      if (score !== undefined) patch.baseScore = String(old.score ?? "");
      if (reviewerNotes !== undefined) patch.baseNotes = String(old.reviewerNotes ?? "");
    }
    return toRecord((await ask<{ row: Row }>("review", { id, ...patch })).row);
  });

import type { NextRequest } from "next/server";
import { admin, AdminError, readBody } from "@/lib/admin/backend";
import { toRecord, type Row } from "@/lib/admin/records";

export const PATCH = (req: NextRequest, { params }: { params: Promise<{ id: string }> }) =>
  admin(req, async (ask) => {
    const { id } = await params;
    const { status, waitlistRank } = await readBody(req);
    if (waitlistRank !== undefined && !(Number.isInteger(waitlistRank) && Number(waitlistRank) >= 1)) throw new AdminError(400, "ลำดับสำรองต้องเป็นเลขตั้งแต่ 1 ขึ้นไป");
    return toRecord((await ask<{ row: Row }>("status", { id, status, rank: waitlistRank })).row);
  });

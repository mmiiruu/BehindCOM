import type { NextRequest } from "next/server";
import { admin } from "@/lib/admin/backend";
import type { AuditEntry } from "@/lib/admin/types";

export const GET = (req: NextRequest, { params }: { params: Promise<{ id: string }> }) =>
  admin(req, async (ask) => (await ask<{ items: AuditEntry[] }>("history", { id: (await params).id })).items);

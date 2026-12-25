import type { NextRequest } from "next/server";
import { admin, readBody } from "@/lib/admin/backend";
import type { AdminUser } from "@/lib/admin/types";

export const PATCH = (req: NextRequest, { params }: { params: Promise<{ id: string }> }) =>
  admin(req, async (ask) => {
    const { id } = await params;
    const { role } = await readBody(req);
    return (await ask<{ user: AdminUser }>("role", { id, role })).user;
  });

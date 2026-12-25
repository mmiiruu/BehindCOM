import type { NextRequest } from "next/server";
import { admin } from "@/lib/admin/backend";
import type { AdminSession, UserRole } from "@/lib/admin/types";
import { readSession } from "@/lib/auth";

export async function GET(req: NextRequest) {
  if (!readSession(req)) return Response.json({ user: null, isMock: false } satisfies AdminSession, { headers: { "cache-control": "private, no-store" } });
  return admin(req, async (ask, user) => {
    const { user: me } = await ask<{ user: { role: UserRole } }>("me");
    return { user: { ...user, role: me.role }, isMock: false } satisfies AdminSession;
  });
}

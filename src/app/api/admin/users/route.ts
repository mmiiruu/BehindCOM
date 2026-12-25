import type { NextRequest } from "next/server";
import { admin } from "@/lib/admin/backend";
import type { AdminUser } from "@/lib/admin/types";

export const GET = (req: NextRequest) => admin(req, async (ask) => (await ask<{ users: AdminUser[] }>("users")).users);

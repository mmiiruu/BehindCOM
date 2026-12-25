import type { NextRequest } from "next/server";
import { admin } from "@/lib/admin/backend";

export const POST = (req: NextRequest) => admin(req, async (ask) => ({ ids: (await ask<{ ids: string[] }>("expire")).ids }));

import type { NextRequest } from "next/server";
import { admin, listAll } from "@/lib/admin/backend";
import { statsOf } from "@/lib/admin/records";

export const GET = (req: NextRequest) => admin(req, async (ask) => statsOf(await listAll(ask)));

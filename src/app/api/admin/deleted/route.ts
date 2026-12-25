import type { NextRequest } from "next/server";
import { admin, listDeleted } from "@/lib/admin/backend";

export const GET = (req: NextRequest) => admin(req, (ask) => listDeleted(ask));

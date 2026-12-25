import type { NextRequest } from "next/server";
import { admin, AdminError, isDate, readBody } from "@/lib/admin/backend";
import { toRecord, type Row } from "@/lib/admin/records";

export const POST = (req: NextRequest) =>
  admin(req, async (ask) => {
    const { confirmBy = "" } = await readBody(req);
    if (confirmBy !== "" && !isDate(confirmBy)) throw new AdminError(400, "วันที่ไม่ถูกต้อง");
    return toRecord((await ask<{ row: Row }>("promote", { confirmBy })).row);
  });

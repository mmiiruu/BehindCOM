import type { NextRequest } from "next/server";
import { admin, AdminError, isDate, readBody, refuse } from "@/lib/admin/backend";
import type { CampSettings } from "@/lib/admin/types";

export const GET = (req: NextRequest) =>
  admin(req, async (ask) => (await ask<{ settings: CampSettings }>("settings")).settings);

export const PATCH = (req: NextRequest) =>
  admin(req, async (ask) => {
    const body = await readBody(req);
    const settings: Partial<CampSettings> = {};
    for (const key of ["open", "announce"] as const) {
      if (!(key in body)) continue;
      const value = body[key];
      if (typeof value !== "boolean") throw refuse("bad_request");
      settings[key] = value;
    }
    for (const key of ["closeAt", "confirmBy"] as const) {
      if (!(key in body)) continue;
      const value = body[key];
      if (value !== "" && !isDate(value)) throw new AdminError(400, "วันที่ไม่ถูกต้อง");
      settings[key] = value;
    }
    return (await ask<{ settings: CampSettings }>("saveSettings", { settings })).settings;
  });

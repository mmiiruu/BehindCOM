import type { NextRequest } from "next/server";
import { admin } from "@/lib/admin/backend";

export const GET = (req: NextRequest, { params }: { params: Promise<{ id: string }> }) =>
  admin(req, async (ask) => {
    const { data } = await ask<{ data: string }>("photo", { id: (await params).id });
    return new Response(new Uint8Array(Buffer.from(data, "base64")), {
      headers: {
        "content-type": "image/jpeg",
        "content-disposition": "inline",
        "cache-control": "private, no-store",
        "x-content-type-options": "nosniff",
      },
    });
  });

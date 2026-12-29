import type { NextRequest } from "next/server";
import { admin, refuse } from "@/lib/admin/backend";
import { fileFields } from "@/lib/admin/fields";

export const GET = (req: NextRequest, { params }: { params: Promise<{ id: string; field: string }> }) =>
  admin(req, async (ask) => {
    const { id, field } = await params;
    if (!fileFields.some((f) => f.id === field)) throw refuse("no_file");
    const { data, ext } = await ask<{ data: string; ext: "pdf" | "jpg" }>("file", { id, key: field });
    // ส่งแบบ stream เพราะ Vercel จำกัดคำตอบแบบก้อนเดียวไว้ที่ 4.5 MB
    return new Response(new Blob([new Uint8Array(Buffer.from(data, "base64"))]).stream(), {
      headers: {
        "content-type": ext === "pdf" ? "application/pdf" : "image/jpeg",
        "content-disposition": `inline; filename="${id.replace(/\W/g, "")}-${field}.${ext}"`,
        "cache-control": "private, no-store",
        "x-content-type-options": "nosniff",
      },
    });
  });

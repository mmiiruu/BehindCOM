import type { NextRequest } from "next/server";
import { admin, listAll } from "@/lib/admin/backend";
import { queryApplicants } from "@/lib/admin/records";
import type { ApplicantQuery } from "@/lib/admin/types";

export const GET = (req: NextRequest) =>
  admin(req, async (ask) => {
    const q = req.nextUrl.searchParams;
    const items = queryApplicants(await listAll(ask), {
      search: q.get("search") ?? "",
      status: (q.get("status") ?? "all") as ApplicantQuery["status"],
      grade: q.get("grade") ?? "all",
      province: q.get("province") ?? "all",
      duplicatesOnly: q.get("duplicates") === "1",
      confirmation: (q.get("confirmation") ?? "all") as ApplicantQuery["confirmation"],
      sort: (q.get("sort") ?? "newest") as ApplicantQuery["sort"],
    });
    return { items, total: items.length };
  });

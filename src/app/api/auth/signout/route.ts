import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth";

export function POST() {
  const res = new NextResponse(null, { status: 204 });
  res.cookies.delete({ name: SESSION_COOKIE, path: "/" });
  res.headers.set("cache-control", "no-store");
  return res;
}

import { connection, NextResponse, type NextRequest } from "next/server";
import { configured, origin, startLogin } from "@/lib/auth";

export async function GET(req: NextRequest) {
  await connection();
  if (!configured()) return NextResponse.redirect(`${origin(req)}/register?login=unavailable`);
  const { url, cookie } = startLogin(req);
  const res = NextResponse.redirect(url);
  res.cookies.set(cookie.name, cookie.value, cookie.options);
  res.headers.set("cache-control", "no-store");
  return res;
}

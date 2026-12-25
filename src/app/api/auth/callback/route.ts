import { after, NextResponse, type NextRequest } from "next/server";
import { configured, finishLogin, OAUTH_COOKIE, origin, sessionCookie } from "@/lib/auth";
import { recordLogin, sheetReady } from "@/lib/sheet";

export async function GET(req: NextRequest) {
  const back = (result?: string, path = "/register") => {
    const res = NextResponse.redirect(`${origin(req)}${path}${result ? `?login=${result}` : ""}`);
    res.cookies.delete({ name: OAUTH_COOKIE, path: "/api/auth" });
    res.headers.set("cache-control", "no-store");
    return res;
  };
  if (!configured()) return back("unavailable");
  // น้องกดยกเลิกที่หน้า Google
  if (req.nextUrl.searchParams.get("error") === "access_denied") return back("cancelled");

  const result = await finishLogin(req).catch(() => null);
  if (!result) return back("failed");
  const res = back(undefined, result.next);
  const c = sessionCookie(result.sub, result.user, req);
  res.cookies.set(c.name, c.value, c.options);
  if (sheetReady()) after(() => recordLogin(result.user).catch((e) => console.error("record login", e)));
  return res;
}

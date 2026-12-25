import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";

/*
 * ล็อกอินด้วย Google แบบ OAuth (authorization code + PKCE) ทำฝั่งเซิร์ฟเวอร์ทั้งหมด
 * ต้องตั้งค่า GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, AUTH_SECRET (ดู .env.example)
 * ถ้ายังไม่ได้ตั้ง กดเข้าสู่ระบบแล้วจะขึ้นว่ายังใช้ไม่ได้
 * ใช้ได้เฉพาะใน Route Handler อย่า import ไฟล์นี้จาก client component
 */

export const SESSION_COOKIE = "camp_session";
export const OAUTH_COOKIE = "camp_oauth";
const SESSION_DAYS = 7;

export type User = { email: string; name: string };
type Session = User & { sub: string; exp: number };

const env = () => ({
  id: process.env.GOOGLE_CLIENT_ID ?? "",
  secret: process.env.GOOGLE_CLIENT_SECRET ?? "",
  key: process.env.AUTH_SECRET ?? "",
});

export const configured = () => {
  const { id, secret, key } = env();
  return Boolean(id && secret && key.length >= 32);
};

/** ที่อยู่เว็บ ใช้ AUTH_URL ถ้าตั้งไว้ (ต้องตรงกับที่ลงทะเบียนใน Google Cloud) */
export const origin = (req: NextRequest) => (process.env.AUTH_URL ?? req.nextUrl.origin).replace(/\/$/, "");
export const redirectUri = (req: NextRequest) => `${origin(req)}/api/auth/callback`;
export const secure = (req: NextRequest) => origin(req).startsWith("https:");

const b64 = (buf: Buffer) => buf.toString("base64url");
const sign = (data: string) => b64(createHmac("sha256", env().key).update(data).digest());

function sealed(value: object) {
  const data = b64(Buffer.from(JSON.stringify(value)));
  return `${data}.${sign(data)}`;
}

function unseal<T>(token: string | undefined): T | null {
  if (!token || !configured()) return null;
  const [data, mac] = token.split(".");
  if (!data || !mac) return null;
  const want = Buffer.from(sign(data));
  const got = Buffer.from(mac);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  try {
    return JSON.parse(Buffer.from(data, "base64url").toString());
  } catch {
    return null;
  }
}

export function readSession(req: NextRequest): User | null {
  const s = unseal<Session>(req.cookies.get(SESSION_COOKIE)?.value);
  if (!s || s.exp < Date.now()) return null;
  return { email: s.email, name: s.name };
}

export function sessionCookie(sub: string, user: User, req: NextRequest) {
  const exp = Date.now() + SESSION_DAYS * 86_400_000;
  return {
    name: SESSION_COOKIE,
    value: sealed({ sub, ...user, exp } satisfies Session),
    options: { httpOnly: true, secure: secure(req), sameSite: "lax" as const, path: "/", maxAge: SESSION_DAYS * 86_400 },
  };
}

/** หลังล็อกอินกลับได้เฉพาะหน้าสมัครหรือหน้าหลังบ้าน ไม่รับที่อยู่อื่น */
const landing = (next?: string | null) => (next && /^\/admin(\/[A-Za-z0-9]+)*$/.test(next) ? next : "/register");

/** เริ่มล็อกอิน: สุ่ม state กับ PKCE เก็บในคุกกี้อายุสั้น แล้วส่งไปหน้า Google */
export function startLogin(req: NextRequest) {
  const state = b64(randomBytes(24));
  const verifier = b64(randomBytes(32));
  const challenge = b64(createHash("sha256").update(verifier).digest());
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: env().id,
    redirect_uri: redirectUri(req),
    response_type: "code",
    scope: "openid email profile",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
    // ให้เลือกบัญชีทุกครั้ง เผื่อใช้เครื่องร่วมกับคนอื่น
    prompt: "select_account",
  }).toString();
  return {
    url,
    cookie: {
      name: OAUTH_COOKIE,
      value: sealed({ state, verifier, next: landing(req.nextUrl.searchParams.get("next")), exp: Date.now() + 600_000 }),
      options: { httpOnly: true, secure: secure(req), sameSite: "lax" as const, path: "/api/auth", maxAge: 600 },
    },
  };
}

/** กลับจาก Google: ตรวจ state แลก code เป็น id_token แล้วอ่านอีเมล */
export async function finishLogin(req: NextRequest): Promise<{ sub: string; user: User; next: string } | null> {
  const q = req.nextUrl.searchParams;
  const saved = unseal<{ state: string; verifier: string; next?: string; exp: number }>(req.cookies.get(OAUTH_COOKIE)?.value);
  const code = q.get("code");
  if (!saved || saved.exp < Date.now() || !code || q.get("state") !== saved.state) return null;

  const { id, secret } = env();
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: id,
      client_secret: secret,
      redirect_uri: redirectUri(req),
      grant_type: "authorization_code",
      code_verifier: saved.verifier,
    }),
    cache: "no-store",
  });
  if (!res.ok) return null;
  const { id_token } = (await res.json()) as { id_token?: string };
  if (!id_token) return null;

  // id_token มาจาก Google ตรงผ่าน HTTPS จึงไม่ต้องตรวจลายเซ็นซ้ำ (OpenID Connect Core 3.1.3.7)
  // แต่ยังตรวจว่าออกให้เว็บนี้ ยังไม่หมดอายุ และอีเมลยืนยันแล้ว
  let claims: { iss?: string; aud?: string; exp?: number; sub?: string; email?: string; email_verified?: boolean; name?: string };
  try {
    claims = JSON.parse(Buffer.from(id_token.split(".")[1], "base64url").toString());
  } catch {
    return null;
  }
  const issuerOk = claims.iss === "https://accounts.google.com" || claims.iss === "accounts.google.com";
  if (!issuerOk || claims.aud !== id || !claims.exp || claims.exp * 1000 < Date.now()) return null;
  if (!claims.sub || !claims.email || claims.email_verified !== true) return null;
  return { sub: claims.sub, user: { email: claims.email.toLowerCase(), name: claims.name ?? "" }, next: landing(saved.next) };
}

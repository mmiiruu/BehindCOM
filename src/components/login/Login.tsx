"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Avatar } from "@/components/Avatar";
import { toast } from "@/components/Feedback";
import { Notice } from "@/components/Notice";
import { rememberNext, safeNext, takeNext, useSession } from "@/lib/session";
import { signOut } from "@/lib/sign-out";

const NOTES: Record<string, string> = {
  cancelled: "ยกเลิกการเข้าสู่ระบบแล้ว กดปุ่มอีกครั้งเมื่อพร้อม",
  failed: "เข้าสู่ระบบไม่สำเร็จ ลองอีกครั้ง ถ้ายังไม่ได้ ลองเปิดใน Chrome หรือ Safari",
  unavailable: "ตอนนี้ยังเข้าสู่ระบบด้วย Google ไม่ได้ ลองใหม่ภายหลัง",
  expired: "หมดเวลาเข้าสู่ระบบ เข้าสู่ระบบด้วยบัญชีเดิมแล้วทำต่อได้เลย คำตอบที่กรอกไว้ยังอยู่ครบ",
};

const never = () => () => {};
/** Google ไม่ให้เข้าสู่ระบบจากเบราว์เซอร์ในแอปเหล่านี้ */
function embeddedApp() {
  const ua = navigator.userAgent;
  if (/\bLine\//i.test(ua)) return "LINE";
  if (/Instagram/i.test(ua)) return "Instagram";
  if (/FBAN|FBAV|FB_IAB/i.test(ua)) return "Facebook";
  if (/TikTok|musical_ly/i.test(ua)) return "TikTok";
  if (/Twitter|MicroMessenger|KAKAOTALK/i.test(ua)) return "แอปอื่น";
  return "";
}

export function Login() {
  const params = useSearchParams();
  return <LoginArea next={safeNext(params.get("next"))} result={params.get("login") ?? ""} />;
}

export function LoginArea({ next, result = "" }: { next: string; result?: string }) {
  const { user } = useSession();
  const app = useSyncExternalStore(never, embeddedApp, () => "");
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    // ออกไปหน้า Google แล้วกดย้อนกลับมา ปุ่มต้องกดได้อีก และไม่จำปลายทางเดิมค้างไว้
    takeNext();
    const shown = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      takeNext();
      setLeaving(false);
    };
    addEventListener("pageshow", shown);
    return () => removeEventListener("pageshow", shown);
  }, []);

  const signIn = () => {
    setLeaving(true);
    // หน้าหลังบ้านเซิร์ฟเวอร์พากลับไปเองได้ หน้าอื่นกลับมาที่ /register ก่อนเสมอ
    const staffPage = next === "/admin" || next.startsWith("/admin/");
    rememberNext(staffPage ? "" : next);
    // เป็น route ของเซิร์ฟเวอร์ ไม่ใช่หน้าเว็บ จึงต้องโหลดใหม่ทั้งหน้า router.push ใช้ไม่ได้
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    location.assign(`/api/auth/google${staffPage ? `?${new URLSearchParams({ next })}` : ""}`);
  };

  const copyLink = () =>
    Promise.resolve(navigator.clipboard?.writeText(location.href) ?? Promise.reject()).then(
      () => toast("คัดลอกลิงก์แล้ว นำไปเปิดใน Chrome หรือ Safari ได้เลย", "success"),
      () => prompt("คัดลอกลิงก์นี้", location.href),
    );

  if (user)
    return (
      <>
        <div className="signed-in">
          <Avatar user={user} />
          <div>
            <b>{user.name || user.email}</b>
            <span>{user.email}</span>
          </div>
        </div>
        <div className="actions">
          <Link className="button button--primary" href={next}>ไปต่อ</Link>
          <button className="button button--quiet" type="button" onClick={() => void signOut("/login")}>ใช้บัญชีอื่น</button>
        </div>
      </>
    );

  return (
    <>
      {app && (
        <div className="auth__notice">
          <Notice tone="warn">
            <strong>เปิดจากในแอปอยู่ใช่ไหม?</strong> Google ไม่อนุญาตให้เข้าสู่ระบบจากเบราว์เซอร์ในแอป LINE, Instagram หรือ Facebook
            กรุณาเปิดหน้านี้ใน Chrome หรือ Safari
            <br />
            {/* LINE อ่านพารามิเตอร์นี้แล้วเปิดเบราว์เซอร์ของเครื่องให้ */}
            {app === "LINE" && <a className="button button--small" href={`/login?${new URLSearchParams({ next, openExternalBrowser: "1" })}`}>เปิดในเบราว์เซอร์</a>}{" "}
            <button className="button button--small" type="button" onClick={copyLink}>คัดลอกลิงก์หน้านี้</button>
          </Notice>
        </div>
      )}
      {NOTES[result] && <div className="auth__notice"><Notice tone="warn" role="alert">{NOTES[result]}</Notice></div>}
      <div className="gsi-slot">
        <button className="google" type="button" onClick={signIn} disabled={leaving} aria-busy={leaving}>
          <svg viewBox="0 0 48 48" aria-hidden="true">
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
            <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
          </svg>
          {leaving ? "กำลังไปหน้า Google…" : "เข้าสู่ระบบด้วย Google"}
        </button>
      </div>
    </>
  );
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { useSession } from "@/lib/session";
import { signOut } from "@/lib/sign-out";
import { useStaff } from "@/lib/staff";
import { ApplyLink } from "./ApplyLink";
import { Avatar } from "./Avatar";

export type RailPage = "login" | "register" | "profile" | "admin";

const PATHS = {
  home: <path d="M4 11.2 12 4.8l8 6.4V20a.8.8 0 0 1-.8.8h-4.7v-6h-5v6H4.8A.8.8 0 0 1 4 20Z" />,
  register: <><rect x="5" y="4" width="14" height="17" rx="2.2" /><path d="M9.2 4V2.8h5.6V4M8.5 10h7M8.5 13.8h7M8.5 17.6h4" /></>,
  profile: <><circle cx="12" cy="8.5" r="3.8" /><path d="M4.5 20c1.2-3.8 4-5.6 7.5-5.6s6.3 1.8 7.5 5.6" /></>,
  admin: <><path d="M12 3.2 19 6v5.6c0 4.4-2.9 7.9-7 9.4-4.1-1.5-7-5-7-9.4V6Z" /><path d="m9 12 2.1 2.1L15.2 10" /></>,
  out: <path d="M14 4h4.2a.8.8 0 0 1 .8.8v14.4a.8.8 0 0 1-.8.8H14M10 8l-4 4 4 4M6 12h10" />,
  login: <path d="M10 4H5.8a.8.8 0 0 0-.8.8v14.4a.8.8 0 0 0 .8.8H10M14 8l4 4-4 4M18 12H8" />,
};

const Item = ({ icon, label }: { icon: keyof typeof PATHS; label: string }) => (
  <>
    <svg viewBox="0 0 24 24" aria-hidden="true">{PATHS[icon]}</svg>
    <span>{label}</span>
  </>
);

/** แถบเมนูด้านซ้ายของทุกหน้ายกเว้นหน้าแรก (มือถือเป็นแถบบน) */
export function Rail({ current }: { current: RailPage }) {
  const { ready, user } = useSession();
  const staff = useStaff() || current === "admin";
  const mark = (page: RailPage) => ({ className: "rail__link", "aria-current": current === page ? ("page" as const) : undefined });

  return (
    <header className="sidebar rail">
      <Link className="sidebar__logo" href="/" aria-label="Lhangjor — กลับหน้าหลัก">
        <Image src="/images/logo.svg" alt="" width={66} height={83} unoptimized loading="eager" />
      </Link>
      <nav className="rail__nav" aria-label="เมนูหลัก">
        <Link className="rail__link" href="/"><Item icon="home" label="หน้าหลัก" /></Link>
        <ApplyLink {...mark("register")}><Item icon="register" label="สมัครค่าย" /></ApplyLink>
        <Link {...mark("profile")} href="/profile"><Item icon="profile" label="โปรไฟล์" /></Link>
        {staff && <Link {...mark("admin")} href="/admin"><Item icon="admin" label="ทีมงาน" /></Link>}
      </nav>
      <div className="rail__foot">
        {user && (
          <>
            <Link className="rail__avatar" href="/profile" aria-label="โปรไฟล์"><Avatar user={user} /></Link>
            <button className="rail__link" type="button" onClick={() => void signOut()}><Item icon="out" label="ออกจากระบบ" /></button>
          </>
        )}
        {ready && !user && <Link {...mark("login")} href="/login"><Item icon="login" label="เข้าสู่ระบบ" /></Link>}
      </div>
    </header>
  );
}

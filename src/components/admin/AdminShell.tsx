"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { camp } from "@/content";
import { clearAdminCache, rememberStaff } from "@/lib/admin/cache";
import { useSession } from "@/lib/admin/data";
import { getMockPreviewRole, setMockPreviewRole } from "@/lib/admin/mock";
import { canAccessAdmin, ROLE_LABELS } from "@/lib/admin/permissions";
import type { UserRole } from "@/lib/admin/types";
import { Icon, Problem } from "./ui";

type Viewer = { email: string; role: UserRole; known: boolean };
const ViewerContext = createContext<Viewer>({ email: "", role: "reader", known: false });
/** ระหว่างรอเช็กสิทธิ์ ให้ถือว่าดูได้อย่างเดียวไปก่อน */
export const useViewer = () => useContext(ViewerContext);

const NAV = [
  { href: "/admin", label: "ภาพรวม", icon: "overview" },
  { href: "/admin/applicants", label: "ผู้สมัคร", icon: "people" },
  { href: "/admin/settings", label: "ตั้งค่าค่าย", icon: "settings" },
  { href: "/admin/users", label: "ทีมงาน", icon: "key", adminOnly: true },
  { href: "/admin/deleted", label: "ที่ลบแล้ว", icon: "trash", adminOnly: true },
] as const;

const ROLES: UserRole[] = ["admin", "selector", "reader", "applicant"];

const signOut = async () => {
  await fetch("/api/auth/signout", { method: "POST" }).catch(() => {});
  clearAdminCache();
  rememberStaff(false);
  // โหลดใหม่ทั้งหน้า เพื่อไม่ให้ข้อมูลของน้องค้างอยู่ในแท็บ
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  location.assign("/");
};

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { data: session, error, reload } = useSession();
  const [preview, setPreview] = useState<UserRole>(() => getMockPreviewRole());
  const user = session?.user;
  const allowed = !!user && canAccessAdmin(user.role);
  const login = `/api/auth/google?next=${encodeURIComponent(pathname)}`;

  useEffect(() => {
    if (session && !session.isMock) rememberStaff(allowed);
  }, [session, allowed]);

  return (
    <div className="adm">
      <header className="adm-side">
        <Link className="adm-brand" href="/admin">
          {camp.name}
          <span>หลังบ้าน</span>
        </Link>
        <nav className="adm-nav" aria-label="เมนูหลังบ้าน">
          {(!session || allowed) &&
            NAV.filter((n) => !("adminOnly" in n) || user?.role === "admin").map((n) => (
              <Link key={n.href} href={n.href} aria-current={(n.href === "/admin" ? pathname === n.href : pathname.startsWith(n.href)) ? "page" : undefined}>
                <Icon name={n.icon} />
                {n.label}
              </Link>
            ))}
        </nav>
        <div className="adm-account">
          {user && (
            <p>
              <span title={user.email}>{user.email}</span>
              <b>{ROLE_LABELS[user.role]}</b>
            </p>
          )}
          <Link href="/"><Icon name="site" /><span>หน้าเว็บค่าย</span></Link>
          {user && !session.isMock && <button type="button" onClick={signOut}><Icon name="out" /><span>ออกจากระบบ</span></button>}
        </div>
      </header>

      <main className="adm-main">
        {session?.isMock && (
          <div className="adm-note adm-mock">
            <p>กำลังดูข้อมูลตัวอย่าง ยังไม่ได้ต่อกับชีตจริง</p>
            <label>
              ดูในบทบาท
              <select
                className="adm-select"
                value={preview}
                onChange={(e) => {
                  setMockPreviewRole(e.target.value as UserRole);
                  setPreview(e.target.value as UserRole);
                  void reload();
                }}
              >
                {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
              </select>
            </label>
          </div>
        )}
        {session && !user ? (
          <div className="adm-state">
            <h1>เข้าสู่ระบบหลังบ้าน</h1>
            <p>ใช้บัญชี Google ที่ผู้ดูแลระบบให้สิทธิ์ไว้</p>
            <a className="btn btn--small" href={login}>เข้าสู่ระบบด้วย Google</a>
          </div>
        ) : session && user && !allowed ? (
          <div className="adm-state">
            <h1>บัญชีนี้ยังเข้าหลังบ้านไม่ได้</h1>
            <p>{user.email} เป็นผู้สมัคร ถ้าเป็นทีมงาน ให้ผู้ดูแลระบบเปลี่ยนบทบาทให้ในหน้าทีมงาน แล้วกดเช็กอีกครั้ง</p>
            <div className="adm-actions">
              <button className="btn btn--small" type="button" onClick={() => void reload()}>เช็กอีกครั้ง</button>
              {!session.isMock && <a className="btn btn--quiet btn--small" href={login}>ใช้บัญชีอื่น</a>}
            </div>
          </div>
        ) : !session && error ? (
          <Problem message={error} retry={() => void reload()} />
        ) : (
          <ViewerContext value={{ email: user?.email ?? "", role: user?.role ?? "reader", known: !!user }}>{children}</ViewerContext>
        )}
      </main>
    </div>
  );
}

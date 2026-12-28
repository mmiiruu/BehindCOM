"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, type ReactNode } from "react";
import { rememberStaff } from "@/lib/admin/cache";
import { useSession } from "@/lib/admin/data";
import { canAccessAdmin, ROLE_LABELS } from "@/lib/admin/permissions";
import type { UserRole } from "@/lib/admin/types";
import { Problem } from "./ui";

type Viewer = { email: string; role: UserRole; known: boolean };
const ViewerContext = createContext<Viewer>({ email: "", role: "reader", known: false });
/** ระหว่างรอเช็กสิทธิ์ ให้ถือว่าดูได้อย่างเดียวไปก่อน */
export const useViewer = () => useContext(ViewerContext);

const NAV = [
  { href: "/admin", label: "ภาพรวม" },
  { href: "/admin/applicants", label: "ผู้สมัคร" },
  { href: "/admin/settings", label: "ตั้งค่าค่าย" },
  { href: "/admin/users", label: "ทีมงาน", adminOnly: true },
  { href: "/admin/deleted", label: "ที่ลบแล้ว", adminOnly: true },
];

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { data: session, error, reload } = useSession();
  const user = session?.user;
  const allowed = !!user && canAccessAdmin(user.role);
  const login = `/api/auth/google?next=${encodeURIComponent(pathname)}`;

  useEffect(() => {
    if (user) rememberStaff(allowed);
  }, [user, allowed]);

  if (session && !user)
    return (
      <section className="card">
        <p className="kicker">Staff only</p>
        <h1 className="page-title">เข้าสู่ระบบทีมงาน</h1>
        <p className="page-lead">ใช้บัญชี Google ที่ผู้ดูแลระบบให้สิทธิ์ไว้</p>
        <div className="actions"><a className="button button--primary" href={login}>เข้าสู่ระบบด้วย Google</a></div>
      </section>
    );

  if (user && !allowed)
    return (
      <section className="card">
        <h1 className="card__title">หน้านี้สำหรับทีมงานเท่านั้น</h1>
        <p className="card__sub">{user.email} เป็นผู้สมัคร ถ้าเป็นทีมงาน ให้ผู้ดูแลระบบเปลี่ยนบทบาทให้ในหน้าทีมงาน แล้วกดเช็กอีกครั้ง</p>
        <div className="actions">
          <button className="button button--primary" type="button" onClick={() => void reload()}>เช็กอีกครั้ง</button>
          <Link className="button" href="/profile">ไปที่โปรไฟล์</Link>
          <a className="button button--quiet" href={login}>ใช้บัญชีอื่น</a>
        </div>
      </section>
    );

  if (!session && error) return <Problem message={error} retry={() => void reload()} />;

  return (
    <>
      <div className="adm-bar">
        <nav className="adm-nav" aria-label="เมนูทีมงาน">
          {NAV.filter((n) => !n.adminOnly || user?.role === "admin").map((n) => (
            <Link key={n.href} href={n.href} aria-current={(n.href === "/admin" ? pathname === n.href : pathname.startsWith(n.href)) ? "page" : undefined}>
              {n.label}
            </Link>
          ))}
        </nav>
        {user && <p className="adm-who"><span>{user.email}</span> <b>{ROLE_LABELS[user.role]}</b></p>}
      </div>
      <ViewerContext value={{ email: user?.email ?? "", role: user?.role ?? "reader", known: !!user }}>{children}</ViewerContext>
    </>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { camp } from "@/content";
import { canAccessAdmin, ROLE_LABELS } from "@/lib/admin/permissions";
import { getMockPreviewRole, setMockPreviewRole } from "@/lib/admin/mock";
import { adminService } from "@/lib/admin/service";
import type { AdminSession, UserRole } from "@/lib/admin/types";
import "@/app/admin/admin.css";

type Props = {
  children: (session: NonNullable<AdminSession["user"]>, isMock: boolean) => ReactNode;
};

const NAV_ITEMS = [
  { href: "/admin", label: "ภาพรวม (Dashboard)" },
  { href: "/admin/applicants", label: "ผู้สมัคร (Applicants)" },
  { href: "/admin/users", label: "ผู้ใช้งาน (Users)" },
  { href: "/admin/deleted", label: "ลบแล้ว (Deleted)", adminOnly: true },
  { href: "/admin/settings", label: "ตั้งค่าค่าย (Settings)" },
];

export function AdminShell({ children }: Props) {
  const pathname = usePathname();
  const [session, setSession] = useState<AdminSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [previewRole, setPreviewRole] = useState<UserRole>(() => getMockPreviewRole());

  const [reloadTick, setReloadTick] = useState(0);

  const reload = () => {
    setLoading(true);
    setError("");
    setReloadTick((t) => t + 1);
  };

  useEffect(() => {
    let active = true;
    adminService
      .getSession()
      .then((s) => {
        if (!active) return;
        setSession(s);
        setError("");
      })
      .catch((e) => {
        if (!active) return;
        setError(e instanceof Error ? e.message : "ไม่สามารถตรวจสอบสิทธิ์ผู้ใช้งานได้");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadTick]);

  const handleRoleSwitch = (nextRole: UserRole) => {
    setMockPreviewRole(nextRole);
    setPreviewRole(nextRole);
    reload();
  };

  return (
    <div className="adm">
      <header className="adm-nav">
        <Link className="adm-nav__brand" href="/admin">
          <span>{camp.name}</span>
          <span className="adm-nav__tag">ADMIN</span>
        </Link>
        <nav className="adm-nav__links" aria-label="เมนูผู้ดูแลระบบ">
          {NAV_ITEMS.filter((item) => !item.adminOnly || session?.user?.role === "admin").map((item) => {
            const active =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="adm-nav__right">
          {session?.user && (
            <div className="adm-nav__user">
              <span>{session.user.email}</span>
              <strong>({session.user.role})</strong>
            </div>
          )}
          <Link className="btn btn--quiet btn--small" href="/">
            หน้าหลักค่าย
          </Link>
        </div>
      </header>

      {session?.isMock && (
        <div className="adm-mock-bar" role="status">
          <div>
            <strong>โหมดข้อมูลตัวอย่าง (Mock Data):</strong>{" "}
            แสดงข้อมูลจำลองสำหรับพัฒนา UI เท่านั้น การตรวจสอบสิทธิ์และการบันทึกข้อมูลจริงต้องเชื่อมต่อ Backend API
          </div>
          <label className="adm-mock-switch">
            <span>จำลองบทบาท UI:</span>
            <select
              aria-label="จำลองบทบาท UI"
              value={previewRole}
              onChange={(e) => handleRoleSwitch(e.target.value as UserRole)}
            >
              <option value="admin">admin</option>
              <option value="selector">selector</option>
              <option value="reader">reader</option>
              <option value="applicant">applicant</option>
            </select>
          </label>
        </div>
      )}

      <main className="adm-main">
        {loading ? (
          <div className="adm-state">กำลังตรวจสอบสิทธิ์และโหลดข้อมูล...</div>
        ) : error ? (
          <div className="adm-state adm-state--error">
            <p>{error}</p>
            <div className="adm-actions-row" style={{ justifyContent: "center" }}>
              <button className="btn btn--quiet btn--small" type="button" onClick={reload}>
                ลองใหม่
              </button>
            </div>
          </div>
        ) : !session?.user ? (
          <div className="adm-state">
            <p>กรุณาเข้าสู่ระบบก่อนเข้าใช้งานระบบจัดการค่าย</p>
            <div className="adm-actions-row" style={{ justifyContent: "center" }}>
              <Link className="btn btn--small" href="/register">
                ไปหน้าเข้าสู่ระบบ
              </Link>
            </div>
          </div>
        ) : !canAccessAdmin(session.user.role) ? (
          <div className="adm-state adm-state--error">
            <p>
              บัญชีของคุณมีสิทธิ์ <strong>{ROLE_LABELS[session.user.role]}</strong>{" "}
              ซึ่งไม่สามารถเข้าถึงหน้าจัดการผู้สมัครได้
            </p>
            <div className="adm-actions-row" style={{ justifyContent: "center" }}>
              <Link className="btn btn--quiet btn--small" href="/register">
                กลับไปหน้าสมัครเข้าค่าย
              </Link>
            </div>
          </div>
        ) : (
          children(session.user, session.isMock)
        )}
      </main>
    </div>
  );
}

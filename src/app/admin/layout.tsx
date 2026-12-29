import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { Subpage } from "@/components/Subpage";
import "../pages.css";
import "./admin.css";

export const metadata: Metadata = { title: "จัดการใบสมัคร", robots: { index: false, follow: false } };

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Subpage current="admin">
      <main className="page page--wide">
        <Suspense fallback={<div className="loading">กำลังโหลด…</div>}>
          <AdminShell>{children}</AdminShell>
        </Suspense>
      </main>
    </Subpage>
  );
}

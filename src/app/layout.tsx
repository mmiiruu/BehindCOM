import type { Metadata, Viewport } from "next";
import { camp } from "@/content";
import { fontVariables } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: `${camp.name} — ${camp.nameEn}`, template: `%s — ${camp.name}` },
  description: camp.description,
};

export const viewport: Viewport = { themeColor: "#14174a" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // data-scroll-behavior: เปลี่ยนหน้าให้ขึ้นบนสุดทันที ไม่ไหลขึ้นช้าๆ ตาม scroll-behavior: smooth
    <html lang="th" className={fontVariables} data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}

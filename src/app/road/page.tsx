import type { Metadata } from "next";
import { Home } from "@/components/Home";
import "../home.css";

// หน้าแรกฉบับถนน เนื้อหาเดียวกับหน้า / ไม่ให้ค้นเจอแยก
export const metadata: Metadata = {
  title: "ฉบับถนน",
  alternates: { canonical: "/" },
  robots: { index: false },
};

export default function Page() {
  return <Home look="road" />;
}

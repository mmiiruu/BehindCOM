import type { Metadata } from "next";
import { Profile } from "@/components/profile/Profile";
import { Subpage } from "@/components/Subpage";
import "../pages.css";

export const metadata: Metadata = {
  title: "โปรไฟล์",
  description: "ดูสถานะใบสมัคร ผลการคัดเลือก และยืนยันสิทธิ์เข้าค่ายหลังจอ COMSCI",
};

export default function ProfilePage() {
  return (
    <Subpage current="profile">
      <main className="page"><Profile /></main>
    </Subpage>
  );
}

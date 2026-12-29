import type { Metadata } from "next";
import { RegisterFlow } from "@/components/register/RegisterFlow";
import { Sparkle } from "@/components/Sprite";
import { Subpage } from "@/components/Subpage";
import { camp } from "@/content";
import { MONTHS_SHORT, rangeText } from "@/lib/dates";
import "../pages.css";

export const metadata: Metadata = {
  title: "สมัครค่าย",
  description: "กรอกใบสมัครค่ายหลังจอ COMSCI ออนไลน์ บันทึกร่างไว้แล้วกลับมากรอกต่อได้",
};

export default function RegisterPage() {
  const { apply, announce, camp: days } = camp.phases;
  return (
    <Subpage current="register">
      <main className="page">
        <Sparkle className="sparkle--gold page-spark-a" />
        <Sparkle className="sparkle--faint page-spark-b" />
        <header className="page-head">
          <p className="kicker">Application</p>
          <h1 className="page-title">สมัครเข้าค่ายหลังจอ Com Sci</h1>
          <p className="page-lead">
            ค่าย 3 วัน 2 คืนสำหรับน้องมัธยมปลายที่อยากลองสายเทคโนโลยี ไม่ต้องมีพื้นฐานมาก่อน
            กรอกใบสมัครให้ครบแล้วกดส่งได้เลย ระบบจะบันทึกร่างให้ระหว่างกรอก
          </p>
          <ul className="meta">
            <li>เปิดรับสมัคร <b>{rangeText(apply, MONTHS_SHORT)}</b></li>
            <li>ประกาศผล <b>{rangeText(announce, MONTHS_SHORT)}</b></li>
            <li>วันค่าย <b>{rangeText(days, MONTHS_SHORT)}</b></li>
            <li><b>ไม่มีค่าใช้จ่าย</b></li>
          </ul>
        </header>
        <RegisterFlow />
      </main>
    </Subpage>
  );
}

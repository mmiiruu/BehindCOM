import type { Metadata } from "next";
import { RegisterFlow } from "@/components/register/RegisterFlow";
import { Subpage } from "@/components/Subpage";
import "../pages.css";

export const metadata: Metadata = {
  title: "สมัครค่าย",
  description: "กรอกใบสมัครค่ายหลังจอ COMSCI ออนไลน์ บันทึกร่างไว้แล้วกลับมากรอกต่อได้",
};

export default function RegisterPage() {
  return (
    <Subpage current="register">
      <main className="page">
        <header className="page-head">
          <h1 className="page-title">สมัครเข้าค่ายหลังจอ Com Sci</h1>
        </header>
        <RegisterFlow />
      </main>
    </Subpage>
  );
}

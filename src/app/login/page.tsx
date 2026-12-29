import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import { Login, LoginArea } from "@/components/login/Login";
import { Subpage } from "@/components/Subpage";
import { camp } from "@/content";
import "../pages.css";

export const metadata: Metadata = {
  title: "เข้าสู่ระบบ",
  description: "เข้าสู่ระบบด้วยบัญชี Google เพื่อสมัครค่ายหลังจอ COMSCI และดูผลการคัดเลือก",
};

const CAST = ["web", "ai", "game", "iot", "cyber"].map((id) => camp.tracks.find((t) => t.id === id)!);

export default function LoginPage() {
  return (
    <Subpage current="login">
      <main className="auth">
        <div className="auth__art">
          <Image className="auth__logo" src="/images/camp-logo.png" alt="หลังจอ COMSCI CAMP" width={1245} height={465} unoptimized preload />
          <p className="auth__tag">{camp.tagline} <span className="nowrap">{camp.name}</span></p>
          <div className="cast" aria-hidden="true">
            {CAST.map((t) => (
              <span key={t.id} className={`cast__char cast__char--${t.id}`}>
                <Image src={t.image} alt="" width={920} height={936} unoptimized loading="eager" />
              </span>
            ))}
          </div>
        </div>

        <section className="card auth__card" aria-labelledby="login-title">
          <p className="kicker">Sign in</p>
          <h1 className="page-title" id="login-title">เข้าสู่ระบบ / สมัครสมาชิก</h1>
          <p className="page-lead">ใช้บัญชี Google ของน้องเพื่อสมัครค่าย บันทึกใบสมัคร และดูผลการคัดเลือก</p>
          <Suspense fallback={<LoginArea next="/profile" />}>
            <Login />
          </Suspense>
          <ul className="auth__notes">
            <li>เข้าสู่ระบบด้วย Google ครั้งแรก ระบบจะสร้างบัญชีให้อัตโนมัติ</li>
            <li>เราได้รับเพียงชื่อและอีเมลจากบัญชี Google เท่านั้น ไม่เห็นรหัสผ่าน</li>
            <li>ใช้บัญชีเดิมทุกครั้ง ทั้งตอนสมัครและตอนดูผลการคัดเลือก</li>
            <li>ค่ายนี้ไม่มีค่าใช้จ่าย และไม่มีการขอให้โอนเงินใดๆ ทั้งสิ้น</li>
          </ul>
        </section>
      </main>
    </Subpage>
  );
}

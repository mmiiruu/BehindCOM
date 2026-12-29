import type { ReactNode } from "react";
import { Feedback } from "./Feedback";
import { Rail, type RailPage } from "./Rail";
import { Sprite } from "./Sprite";

/** กรอบของทุกหน้ายกเว้นหน้าแรก: แถบเมนูด้านซ้าย กล่องยืนยัน และข้อความแจ้งเตือน */
export function Subpage({ current, children }: { current: RailPage; children: ReactNode }) {
  return (
    <div className="site subpage">
      <Sprite />
      <Rail current={current} />
      {children}
      <Feedback />
    </div>
  );
}

"use client";

import { useState } from "react";
import { MONTHS } from "@/form";
import type { ApplyResult } from "@/lib/apply";

const day = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y + 543}`;
};

const PROBLEMS: Record<string, string> = {
  signed_out: "หมดเวลาเข้าสู่ระบบ รีเฟรชหน้านี้แล้วเข้าสู่ระบบอีกครั้ง",
  confirm_closed: "เลยกำหนดยืนยันสิทธิ์แล้ว ติดต่อทีมงานค่าย",
  already_declined: "น้องสละสิทธิ์ไปแล้ว ถ้ากดผิดให้ติดต่อทีมงานค่าย",
  not_accepted: "ผลของน้องมีการเปลี่ยนแปลง รีเฟรชหน้านี้เพื่อดูผลล่าสุด",
};

export function Result({ result, onChange }: { result: ApplyResult; onChange: (r: ApplyResult) => void }) {
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const send = async (answer: "confirmed" | "declined") => {
    if (answer === "declined" && !confirm("สละสิทธิ์แล้วเปลี่ยนใจไม่ได้ ที่ของน้องจะให้ตัวสำรองคนถัดไป ยืนยันสละสิทธิ์ไหม")) return;
    setSending(true);
    setError("");
    try {
      const res = await fetch("/api/apply/confirm", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ answer }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok) onChange(body.result);
      else setError(PROBLEMS[body.error] ?? "บันทึกไม่สำเร็จ ลองอีกครั้ง");
    } catch {
      setError("บันทึกไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วลองอีกครั้ง");
    } finally {
      setSending(false);
    }
  };

  if (result.status === "pending") return <p className="notice">ประกาศผลแล้ว แต่ใบสมัครของน้องยังไม่มีผล ติดต่อทีมงานค่าย</p>;
  if (result.status === "rejected") return <p className="notice">ครั้งนี้น้องยังไม่ผ่านการคัดเลือก ขอบคุณที่ตั้งใจทำใบสมัครมาให้พี่ๆ อ่าน</p>;
  if (result.status === "waitlist")
    return (
      <p className="notice">
        น้องเป็นตัวสำรอง{result.waitlistRank ? `ลำดับที่ ${result.waitlistRank}` : ""} ถ้ามีที่ว่างผลในหน้านี้จะเปลี่ยน และพี่ๆ จะติดต่อไป
      </p>
    );

  return (
    <div className="notice">
      <h2>น้องผ่านการคัดเลือก</h2>
      {result.answer === "confirmed" && <p>ยืนยันสิทธิ์แล้ว เจอกันที่ค่าย</p>}
      {result.answer === "declined" && <p>น้องสละสิทธิ์แล้ว ขอบคุณที่แจ้งพี่ๆ</p>}
      {result.answer === "" && result.canAnswer && (
        <p>{result.confirmBy ? `กดยืนยันสิทธิ์ภายในวันที่ ${day(result.confirmBy)}` : "กดยืนยันสิทธิ์เพื่อรักษาที่ของน้อง"}</p>
      )}
      {(result.answer === "expired" || (result.answer === "" && !result.canAnswer)) && <p>เลยกำหนดยืนยันสิทธิ์แล้ว ติดต่อทีมงานค่าย</p>}
      {result.canAnswer && (
        <div className="actions">
          <button className="btn btn--quiet" type="button" disabled={sending} onClick={() => send("declined")}>สละสิทธิ์</button>
          {result.answer === "" && (
            <button className="btn" type="button" disabled={sending} aria-busy={sending} onClick={() => send("confirmed")}>ยืนยันสิทธิ์</button>
          )}
        </div>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}

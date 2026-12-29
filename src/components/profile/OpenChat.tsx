"use client";

import Image from "next/image";
import { toast } from "@/components/Feedback";
import { camp } from "@/content";

export function OpenChat() {
  const { title, name, text, url, qr } = camp.openChat;

  const copy = () =>
    Promise.resolve(navigator.clipboard?.writeText(url) ?? Promise.reject()).then(
      () => toast("คัดลอกลิงก์แล้ว", "success"),
      () => prompt("คัดลอกลิงก์นี้", url),
    );

  return (
    <section className="card" aria-labelledby="openchat-title">
      <h2 className="card__title" id="openchat-title">{title}</h2>
      <div className="openchat">
        <Image className="openchat__qr" src={qr} alt="QR Code เข้าร่วม LINE OpenChat ของค่าย" width={176} height={176} unoptimized />
        <div>
          <p className="openchat__name">“{name}”</p>
          <p className="openchat__text">{text}</p>
          <div className="actions">
            <a className="button button--primary" href={url} target="_blank" rel="noopener noreferrer">เข้าร่วม LINE OpenChat</a>
            <button className="button" type="button" onClick={copy}>คัดลอกลิงก์</button>
          </div>
        </div>
      </div>
    </section>
  );
}

import Image from "next/image";
import { camp } from "@/content";
import { rangeText } from "@/lib/dates";
import { Activity } from "./Activity";
import { ApplyLink } from "./ApplyLink";
import { Faq } from "./Faq";
import { Location } from "./Location";
import { Phases } from "./Phases";
import { SiteNav } from "./SiteNav";
import { Clouds, Sky } from "./Sky";

const instagram = [
  { label: "Instagram ค่ายหลังจอ", handle: "@lhangjor.comsci", url: "https://www.instagram.com/lhangjor.comsci/" },
  { label: "Instagram ชุมนุมคอมไซน์", handle: "@ku.comsciclub", url: "https://www.instagram.com/ku.comsciclub/" },
];

export function Home() {
  return (
    <div className="site landing">
      <SiteNav />
      <main id="main">
        <Hero />
        <About />
        <Sky scene="activity" />
        <Activity />
        <Sky scene="schedule" />
        <Schedule />
        <Sky scene="faq" />
        <Faq />
        <Sky scene="location" />
        <Location />
        <Contact />
      </main>
      <Footer />
    </div>
  );
}

function Hero() {
  return (
    <section className="landing-hero" id="top" aria-labelledby="hero-title">
      <div className="landing-hero__orbit landing-hero__orbit--one" aria-hidden="true" />
      <div className="landing-hero__orbit landing-hero__orbit--two" aria-hidden="true" />
      <div className="landing-hero__inner">
        <p className="landing-hero__kicker">ค่ายวิทยาการคอมพิวเตอร์ · มหาวิทยาลัยเกษตรศาสตร์</p>
        <h1 id="hero-title"><Image src="/images/camp-logo.png" alt="หลังจอ COMSCI CAMP" width={1245} height={465} unoptimized preload /></h1>
        <p className="landing-hero__headline">
          {/* ตัดบรรทัดได้เฉพาะระหว่างวลี */}
          <span>เปิดโลกการเรียนรู้</span> <span>ค้นหาตัวตนที่ใช่</span> <span>ไปกับ หลังจอ COMSCI</span>
        </p>
        <p className="landing-hero__desc">{camp.description}</p>
        <p className="landing-hero__date">วันเข้าค่าย <strong>{rangeText(camp.phases.camp)}</strong></p>
        <div className="landing-hero__actions">
          <ApplyLink className="landing-button landing-button--primary">สมัครเข้าค่าย</ApplyLink>
          <a className="landing-button landing-button--outline" href="#about">รู้จักค่าย</a>
        </div>
      </div>
    </section>
  );
}

function About() {
  return (
    <section className="landing-section landing-about" id="about" aria-labelledby="about-title">
      <div>
        <h2 id="about-title">หลังจอ COMSCI<br />คืออะไร?</h2>
        <p>หลังจอคอมไซน์เป็นค่ายสำหรับน้อง ๆ มัธยมปลายที่อยากค้นหาตัวเองในสายเทคโนโลยี ไม่ต้องมีพื้นฐานมาก่อน กิจกรรมเข้าใจง่าย สนุก และได้ลงมือทำจริง</p>
        <p>สงสัยเรื่องการเรียนหรืออาชีพในอนาคต ถามพี่ ๆ ได้เลย พร้อมเจอเพื่อนใหม่ที่สนใจเรื่องเดียวกัน</p>
        <a className="landing-text-link" href="#activity">ดูกิจกรรมในค่าย</a>
      </div>
      <Image src="/images/about-laptop-v2.webp" alt="ภาพแล็ปท็อปแสดงหน้าต่างเขียนโปรแกรมในธีมหลังจอ" width={1180} height={992} unoptimized />
    </section>
  );
}

function Schedule() {
  return (
    <section className="landing-section" id="schedule" aria-labelledby="schedule-title">
      <h2 id="schedule-title">กำหนดการ</h2>
      <p className="landing-section__sub">ตั้งแต่วันเปิดรับสมัครไปจนถึงวันเข้าค่าย</p>
      <Phases />
    </section>
  );
}

function Contact() {
  return (
    <section className="landing-section landing-contact" id="contact" aria-labelledby="contact-title">
      <div>
        <h2 id="contact-title">ติดต่อเรา</h2>
        <p className="landing-section__sub">ติดตามข่าวสารและสอบถามพี่ ๆ ทีมงานค่ายได้ทางช่องทางเหล่านี้</p>
      </div>
      <ul className="landing-contact__links">
        {instagram.map((item) => (
          <li key={item.handle}>
            <a href={item.url} target="_blank" rel="noopener noreferrer" aria-label={`${item.label} ${item.handle} (เปิดแท็บใหม่)`}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><path d="M17.5 6.5h.01" strokeLinecap="round" strokeWidth="2.4" /></svg>
              <span><small>{item.label}</small><strong>{item.handle}</strong></span>
            </a>
          </li>
        ))}
        <li>
          <a href={camp.openChat.url} target="_blank" rel="noopener noreferrer" aria-label="LINE OpenChat ติดต่อและสอบถาม (เปิดแท็บใหม่)">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5c-5 0-9 3.2-9 7.2 0 3.6 3.2 6.6 7.5 7.1v3c3.3-1.7 10.5-5 10.5-10.1 0-4-4-7.200-9-7.200Z" /></svg>
            <span><small>LINE OPENCHAT · ติดต่อและสอบถาม</small><strong>{camp.openChat.name}</strong></span>
          </a>
        </li>
      </ul>
    </section>
  );
}

function Footer() {
  return (
    <footer className="landing-footer" id="sponsors">
      <Clouds />
      <div className="landing-footer__inner">
        <div className="landing-footer__org">
          <Image src="/images/logo.svg" alt="โลโก้ชุมนุมนิสิตภาควิชาวิทยาการคอมพิวเตอร์" width={26} height={33} unoptimized />
          <p>จัดโดย {camp.organizer.join(" · ")}</p>
        </div>
        <a href="#top">กลับขึ้นด้านบน</a>
      </div>
    </footer>
  );
}

import Image from "next/image";
import { camp } from "@/content";
import { rangeText } from "@/lib/dates";
import { Activity } from "./Activity";
import { ApplyLink } from "./ApplyLink";
import { Faq } from "./Faq";
import { Location } from "./Location";
import { Reveal } from "./Reveal";
import { SiteNav } from "./SiteNav";

const instagram = [
  { label: "Instagram ชุมนุมคอมไซน์", handle: "@ku.comsciclub", url: "https://www.instagram.com/ku.comsciclub/" },
  { label: "Instagram ค่ายหลังจอ", handle: "@lhangjor.comsci", url: "https://www.instagram.com/lhangjor.comsci/" },
];

export function Home() {
  return (
    <div className="site landing">
      <SiteNav />
      <main id="main">
        <Hero />
        <About />
        <Activity />
        <Timeline />
        <Faq />
        <Location />
        <Contact />
      </main>
      <Footer />
      <Reveal />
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
        <p className="landing-hero__headline">เปิดโลกการเรียนรู้ ค้นหาตัวตนที่ใช่ไปกับ <strong>หลังจอ COMSCI</strong></p>
        <p className="landing-hero__desc">{camp.description}</p>
        <div className="landing-hero__date"><span>วันเข้าค่าย</span><strong>{rangeText(camp.phases.camp, undefined, "–")}</strong></div>
        <div className="landing-hero__actions">
          <ApplyLink className="landing-button landing-button--primary">สมัครเข้าค่าย <span aria-hidden="true">↗</span></ApplyLink>
          <a className="landing-button landing-button--outline" href="#about">รู้จักค่าย <span aria-hidden="true">↓</span></a>
        </div>
      </div>
      <a className="landing-hero__scroll" href="#about">เลื่อนดูรายละเอียด <span aria-hidden="true">↓</span></a>
    </section>
  );
}

function About() {
  return (
    <section className="landing-section landing-about" id="about" aria-labelledby="about-title">
      <div className="landing-about__copy">
        <p className="landing-eyebrow">รู้จักค่าย</p>
        <h2 id="about-title">หลังจอ COMSCI<br /><span>คืออะไร?</span></h2>
        <p>หลังจอคอมไซน์เป็นค่ายสำหรับน้อง ๆ มัธยมปลายที่อยากค้นหาตัวเองในสายเทคโนโลยี ไม่ต้องมีพื้นฐานมาก่อน กิจกรรมเข้าใจง่าย สนุก และได้ลงมือทำจริง</p>
        <p>สงสัยเรื่องการเรียนหรืออาชีพในอนาคต ถามพี่ ๆ ได้เลย พร้อมเจอเพื่อนใหม่ที่สนใจเรื่องเดียวกัน</p>
        <a className="landing-text-link" href="#activity">ดูกิจกรรมในค่าย <span aria-hidden="true">↗</span></a>
      </div>
      <div className="landing-about__visual">
        <Image src="/images/about-laptop.jpg" alt="ภาพแล็ปท็อปแสดงหน้าต่างเขียนโปรแกรมในธีมหลังจอ" width={1180} height={992} unoptimized />
      </div>
    </section>
  );
}

function Timeline() {
  const phases = Object.values(camp.phases);
  return (
    <section className="landing-section landing-timeline" id="schedule" aria-labelledby="schedule-title">
      <div className="landing-section__head">
        <div><p className="landing-eyebrow">วันสำคัญของค่าย</p><h2 id="schedule-title">กำหนดการ</h2></div>
        <p>ตั้งแต่วันเปิดรับสมัครไปจนถึงวันเข้าค่าย</p>
      </div>
      <ol className="landing-timeline__list">
        {phases.map((phase, index) => (
          <li key={phase.title}>
            <span className="landing-timeline__number">{String(index + 1).padStart(2, "0")}</span>
            <h3>{phase.title}</h3>
            <time dateTime={phase.start}>{rangeText(phase, undefined, "–")}</time>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Contact() {
  return (
    <section className="landing-section landing-contact" id="contact" aria-labelledby="contact-title">
      <div className="landing-contact__intro">
        <Image className="landing-contact__logo" src="/images/camp-logo.png" alt="" width={1245} height={465} unoptimized />
        <p className="landing-eyebrow">ช่องทางติดต่อ</p>
        <h2 id="contact-title">ติดต่อเรา</h2>
        <p>ติดตามข่าวสารและสอบถามพี่ ๆ ทีมงานค่ายได้ทางช่องทางเหล่านี้</p>
      </div>
      <div className="landing-contact__links">
        {instagram.map((item) => (
          <a key={item.handle} href={item.url} target="_blank" rel="noopener noreferrer" aria-label={`${item.label} ${item.handle} (เปิดแท็บใหม่)`}>
            <span className="landing-contact__icon" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle className="landing-contact__dot" cx="17.5" cy="6.5" r="1" /></svg></span>
            <span><small>{item.label}</small><strong>{item.handle}</strong></span><span aria-hidden="true">↗</span>
          </a>
        ))}
        <a href={camp.openChat.url} target="_blank" rel="noopener noreferrer" aria-label="LINE OpenChat ติดต่อและสอบถาม (เปิดแท็บใหม่)">
          <span className="landing-contact__icon landing-contact__icon--line" aria-hidden="true">LINE</span>
          <span><small>LINE OPENCHAT · ติดต่อและสอบถาม</small><strong>{camp.openChat.name}</strong></span><span aria-hidden="true">↗</span>
        </a>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="landing-footer" id="sponsors">
      <div><p className="landing-eyebrow">จัดโดย</p><p>{camp.organizer.join(" · ")}</p></div>
      <a href="#top">กลับขึ้นด้านบน <span aria-hidden="true">↑</span></a>
    </footer>
  );
}

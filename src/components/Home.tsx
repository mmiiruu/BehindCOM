import Image from "next/image";
import { Fragment } from "react";
import { camp } from "@/content";
import { rangeText } from "@/lib/dates";
import { Activity } from "./Activity";
import { ApplyLink } from "./ApplyLink";
import { Phases } from "./Phases";
import { Reveal } from "./Reveal";
import { SiteNav } from "./SiteNav";
import { Sparkle, Sprite } from "./Sprite";

export function Home() {
  return (
    <div className="site">
      <Sprite />
      <SiteNav />
      <main>
        <Hero />
        <About />
        <Activity />
        <Timeline />
      </main>
      <Footer />
      <Reveal />
    </div>
  );
}

function Hero() {
  return (
    <section className="hero" id="top">
      <div className="hero__deco hero__deco--top" aria-hidden="true">
        <div className="lines"><i className="lines__long" /><i className="lines__s" /><i /><i /><i /><i className="lines__s" /></div>
        <p className="hero__tagline">{camp.nameEn}</p>
      </div>
      <Sparkle className="sparkle--gold hero__spark-a" />
      <Sparkle className="sparkle--faint hero__spark-b" />

      <div className="hero__content">
        <h1 className="hero__logo">
          <Image src="/images/camp-logo.png" alt="หลังจอ COMSCI CAMP" width={1245} height={465} unoptimized preload />
        </h1>
        <p className="hero__subtitle">{camp.tagline} <span className="nowrap">{camp.name}</span></p>
        <div className="hero__actions">
          <ApplyLink className="btn btn--primary">
            Register!
            <svg className="btn__icon" viewBox="0 0 12 10" aria-hidden="true"><path d="M1 5h10M6.5 1 11 5 6.5 9" /></svg>
          </ApplyLink>
          <a className="btn btn--ghost" href="#about">
            อ่านรายละเอียด
            <svg className="btn__icon btn__icon--down" viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1l4 4 4-4" /></svg>
          </a>
        </div>
      </div>

      <div className="hero__deco hero__deco--bottom" aria-hidden="true">
        <svg className="slashes" viewBox="0 0 409 38">
          <path d="M3.3 34.7l34.4-31.4M44 34.7l34.4-31.4M84.7 34.7l34.4-31.4M125.4 34.7l34.4-31.4M166.1 34.7l34.4-31.4M206.8 34.7l34.4-31.4M247.5 34.7l34.4-31.4M288.2 34.7l34.4-31.4M328.9 34.7l34.4-31.4M369.6 34.7l34.4-31.4" />
        </svg>
        <div className="lines lines--reverse"><i className="lines__s" /><i /><i /><i /><i className="lines__s" /><i className="lines__long" /></div>
      </div>
    </section>
  );
}

function About() {
  return (
    <section className="about" id="about" aria-labelledby="about-title">
      <Sparkle className="sparkle--faint about__spark-a" />
      <Sparkle className="sparkle--gold about__spark-b" />
      <div className="about__rule about__rule--top" aria-hidden="true" />

      <div className="about__text">
        <h2 className="about__title" id="about-title">หลังจอ Com Sci คืออะไร?</h2>
        <div className="about__body">
          <p>
            หลังจอคอมไซน์คือค่ายที่จัดขึ้นสำหรับน้องๆมัธยมศึกษาตอนปลายที่มีความสนใจและอยากค้นหาตัวเองในสาย
            เทคโนโลยี โดยไม่จำเป็นต้องมีพื้นฐานมาก่อน ตลอดระยะเวลาในค่าย
            น้องๆจะได้เรียนรู้ผ่านกิจกรรมที่ออกแบบมาให้เข้าใจง่าย สนุก และได้ลองลงมือปฏิบัติจริง
          </p>
          <p>
            นอกจากเนื้อหาวิชาการและทักษะที่นำไปต่อยอดได้จริงแล้วค่ายนี้ยังเป็นพื้นที่เปิดกว้างให้ทุกคน
            <br className="br-desktop" />{" "}
            ได้แลกเปลี่ยนไอเดียถามตอบทุกข้อสงสัยเกี่ยวกับการเรียนและอาชีพในอนาคตกับพี่ๆ
            พร้อมสร้างมิตรภาพดีๆ จากเพื่อนใหม่ที่มีความสนใจเดียวกัน
          </p>
        </div>
      </div>

      <Image className="about__art" src="/images/about-laptop.jpg" alt="" width={1180} height={992} unoptimized aria-hidden="true" />

      <svg className="about__slashes about__slashes--faint" viewBox="0 0 34.5 370.5" aria-hidden="true">
        <path d="M3.1 3.1l28.3 32.8M3.1 39.93l28.3 32.8M3.1 76.76l28.3 32.8M3.1 113.59l28.3 32.8M3.1 150.42l28.3 32.8M3.1 187.25l28.3 32.8M3.1 224.08l28.3 32.8M3.1 260.91l28.3 32.8M3.1 297.74l28.3 32.8M3.1 334.57l28.3 32.8" />
      </svg>
      <svg className="about__slashes" viewBox="0 0 38 409" aria-hidden="true">
        <path d="M3.5 3.5l31 36M3.5 44.17l31 36M3.5 84.84l31 36M3.5 125.51l31 36M3.5 166.18l31 36M3.5 206.85l31 36M3.5 247.52l31 36M3.5 288.19l31 36M3.5 328.86l31 36M3.5 369.53l31 36" />
      </svg>
      <div className="about__rule about__rule--bottom" aria-hidden="true" />
      <svg className="about__ticks" viewBox="0 0 51 36" aria-hidden="true"><path d="M.5 0v36M49.5 0v36" /></svg>
      <svg className="about__circuit" viewBox="0 0 345 95" aria-hidden="true">
        <path d="M0 59.5h104.5l30.5-31h91l28-28h88.5M50 81h81l30-33h81l29.5-30h70M108 92h35l32.5-32.5h89L296 28h45.5" />
        <circle cx="104.5" cy="59.5" r="3.75" />
        <circle cx="226" cy="28.5" r="3.75" />
        <circle cx="131" cy="81" r="3.75" />
      </svg>
    </section>
  );
}

function Timeline() {
  const phases = Object.values(camp.phases).map((p) => ({ title: p.title, end: p.end, date: rangeText(p, undefined, "-") }));
  return (
    <section className="timeline" id="schedule" aria-labelledby="timeline-title">
      <header className="timeline__head">
        <h2 className="timeline__title" id="timeline-title">กำหนดการ</h2>
        <p className="timeline__sub" lang="en">Timeline</p>
      </header>
      <div className="timeline__body">
        <svg className="timeline__line" viewBox="0 -20 660 1000" aria-hidden="true">
          <defs>
            <linearGradient id="spine-fade" gradientUnits="userSpaceOnUse" x1="0" y1="-7" x2="0" y2="958">
              <stop offset="0" stopColor="#fff" stopOpacity="0" />
              <stop offset=".1" stopColor="#fff" stopOpacity=".75" />
              <stop offset=".11" stopColor="#fff" />
              <stop offset=".89" stopColor="#fff" />
              <stop offset=".9" stopColor="#fff" stopOpacity=".72" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path className="timeline__spine" d="M330 -7V958" />
          <path className="timeline__wave timeline__wave--dashed" d="M321 33C304.2 53.7 288.8 74.3 282.7 95" />
          <path className="timeline__wave" d="M283.4 133C300.8 187 380 241 380 295C380 355.7 280 416.3 280 477C280 537.7 380 598.3 380 659C380 719.7 280 780.3 280 841" />
          <path className="timeline__wave timeline__wave--dashed" d="M280.9 851C284.4 871.7 298.3 892.3 314.6 913" />
          <g className="timeline__stars">
            <use href="#sparkle" x="267" y="100" width="26" height="26" />
            <use href="#sparkle" x="350" y="326" width="34" height="34" />
            <use href="#sparkle" x="281" y="414" width="28" height="28" />
            <use href="#sparkle" x="366" y="645" width="28" height="28" />
            <circle cx="380" cy="295" r="5" />
            <circle cx="280" cy="477" r="5" />
            <circle cx="280" cy="841" r="5" />
          </g>
        </svg>
        <Phases phases={phases} />
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="footer" id="sponsors">
      <div className="footer__box">
        <h2 className="footer__label" lang="en">Organized by</h2>
        <svg className="footer__logo" viewBox="0 0 1286 1612" role="img" aria-label="โลโก้ชุมนุมนิสิตภาควิชาวิทยาการคอมพิวเตอร์">
          <path fill="#3fa9f5" d="M793 3 963 173 345 791 696 1142 524 1314 3 793Z" />
          <path fill="#e6e6e6" d="M1109 302 1280 473 963 790 1286 1113 790 1609 619 1437 942 1113 620 791Z" />
        </svg>
        <p className="footer__org">
          {camp.organizer.map((line, i) => (
            <Fragment key={line}>{i > 0 && <br />}{line}</Fragment>
          ))}
        </p>
        <h2 className="footer__label footer__label--sponsors" lang="en">Sponsors</h2>
        <ul className="sponsors">
          {camp.sponsors.map((s, i) => (
            <li key={i}><Image src={s.image} alt={s.name} width={242} height={221} unoptimized /></li>
          ))}
        </ul>
      </div>
    </footer>
  );
}

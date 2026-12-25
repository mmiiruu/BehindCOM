import Link from "next/link";
import type { CSSProperties } from "react";
import { ApplyLink } from "@/components/ApplyLink";
import { Found } from "@/components/Found";
import { Scene } from "@/components/Scene";
import { SiteNav } from "@/components/SiteNav";
import { camp, type Look } from "@/content";

const order = (i: number, n: number) => ({ "--i": i, "--n": n }) as CSSProperties;

/** เนื้อหาหน้าแรก ใช้ทั้งหน้า / และ /road ต่างกันแค่ภาพประกอบ */
export function Home({ look }: { look: Look }) {
  const { hero, about } = camp;
  const words = about.statement.flat().length;
  return (
    <div data-look={look}>
      <SiteNav />
      <main id="top">
        <section className="hero">
          <div className="wrap hero__text">
            <h1>
              {hero.title.map((part, i) => (
                <span className="rise" key={part} style={order(i, 2)}>
                  <span><Found>{part}</Found></span>
                </span>
              ))}
            </h1>
            <div className="hero__foot">
              <p className="lead">
                {hero.lead} <strong>{hero.date}</strong>
              </p>
              <ApplyLink />
            </div>
          </div>
          <div className="hero__stage"><Scene place="hero" look={look} /></div>
        </section>

        <section className="about" id="about">
          <div className="wrap about__grid">
            <h2 className="statement">
              {about.statement.map((phrase, p) => (
                <span key={p}>
                  {phrase.map((word, i) => (
                    <span key={word} style={order(about.statement.slice(0, p).flat().length + i, words)}><Found>{word}</Found></span>
                  ))}
                </span>
              ))}
            </h2>
            <div className="about__text">
              {about.paragraphs.map((p) => (
                <p className="lead" key={p}>{p}</p>
              ))}
            </div>
          </div>
        </section>

        <section className="days" aria-labelledby="days-title">
          <h2 className="wrap days__title" id="days-title"><Found>สามวันของการค้นหา</Found></h2>
          <ol className="wrap">
            {camp.days.map((day) => (
              <li className="day" key={day.iso}>
                <span className="day__number" aria-hidden="true">{day.number}</span>
                <div className="day__text">
                  <h3>{day.title}</h3>
                  <time dateTime={day.iso}>{day.date}</time>
                  <p className="lead">{day.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="wrap" id="dates">
          <div className="slab">
            <h2>กำหนดการรับสมัคร</h2>
            <ol className="line">
              {camp.dates.map((d, i) => (
                <li key={d.iso} style={order(i, camp.dates.length)}>
                  <time dateTime={d.iso}>{d.date}</time>
                  <span>{d.label}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="wrap who" id="who">
          <h2><Found>เรากำลังค้นหาคนแบบนี้</Found></h2>
          <ul>
            {camp.qualifications.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ul>
        </section>

        <section className="faq" id="faq">
          <div className="wrap faq__grid">
            <h2><Found>คำถามที่ถูกค้นหาบ่อย</Found></h2>
            <div className="faq__list">
              {camp.faq.map((f, i) => (
                <details key={f.q} name="faq" open={i === 0}>
                  <summary>
                    {f.q}
                    <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12M10 4v12" /></svg>
                  </summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <div>
          <section className="wrap close">
            <h2><Found>พร้อมเริ่มค้นหาหรือยัง</Found></h2>
            <p className="lead">สมัครได้ถึง {camp.closing}</p>
            <ApplyLink />
          </section>
          <footer className="wrap foot" id="contact">
            <h2>ติดต่อทีมค่าย</h2>
            <dl>
              {camp.contacts.map((c) => (
                <div key={c.label}>
                  <dt>{c.label}</dt>
                  <dd>{c.href ? <a href={c.href}>{c.value}</a> : c.value}</dd>
                </div>
              ))}
            </dl>
            <p>{camp.draftNote}</p>
            <Link className="foot__staff" href="/admin">สำหรับทีมงานค่าย</Link>
          </footer>
          <div className="close__stage"><Scene place="close" look={look} /></div>
        </div>
      </main>
    </div>
  );
}

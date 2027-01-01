"use client";

import { useRef, useState, type ReactNode } from "react";
import { camp, type TravelMode, type TravelRoute } from "@/content";
import { rangeText } from "@/lib/dates";

const ICONS: Record<TravelMode["id"] | "close", ReactNode> = {
  rail: <><rect x="5" y="3" width="14" height="14" rx="3" /><path d="M5 11h14M9 14h.01M15 14h.01M8 21l2-4M16 21l-2-4" /></>,
  bus: <><rect x="4" y="3" width="16" height="15" rx="2.5" /><path d="M4 11h16M8 3v8M16 3v8M7.5 21v-3M16.5 21v-3M8 14.5h.01M16 14.5h.01" /></>,
  van: <><path d="M3 16V8.5A2.5 2.5 0 0 1 5.5 6H15l5 5v5H3Z" /><path d="M3 11h17M10 6v5" /><circle cx="7" cy="17" r="2" /><circle cx="16.5" cy="17" r="2" /></>,
  train: <><path d="M7 3h10a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Z" /><path d="M4 10h16M12 3v7M7 21l2-4M17 21l-2-4M8 13.5h.01M16 13.5h.01" /></>,
  plane: <path d="M10.5 13.5 4 11l1.5-1.5 7 1L16 7c1-1 2.6-1.4 3.2-.8.6.6.2 2.2-.8 3.2l-3.5 3.5 1 7L14.4 21l-2.5-6.5L9 17.3V20l-1.5 1.5L6 18l-3.5-1.5L4 15h2.7Z" />,
  car: <><path d="M5 17H3.5v-4.2L5.6 7.6A2 2 0 0 1 7.5 6.3h9a2 2 0 0 1 1.9 1.3l2.1 5.2V17H19" /><path d="M3.5 12.5h17M9 17h6" /><circle cx="7" cy="17" r="2" /><circle cx="17" cy="17" r="2" /></>,  close: <path d="M6 6l12 12M18 6 6 18" />,
};

const Icon = ({ name }: { name: keyof typeof ICONS }) => <svg viewBox="0 0 24 24" aria-hidden="true">{ICONS[name]}</svg>;

/** สถานที่จัดค่าย แผนที่ และวิธีการเดินทาง ข้อมูลแก้ได้ที่ camp.venue ใน src/content.ts */
export function Location() {
  const { venue, phases, openChat } = camp;
  const dialog = useRef<HTMLDialogElement>(null);
  const [mode, setMode] = useState<TravelMode>();
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venue.mapQuery)}`;
  const embedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(venue.mapQuery)}&hl=th&z=16&output=embed`;

  const open = (next: TravelMode) => {
    setMode(next);
    dialog.current?.showModal();
    dialog.current?.scrollTo(0, 0);
  };
  const close = () => dialog.current?.close();

  return (
    <section className="landing-section landing-location" id="location" aria-labelledby="location-title">
      <h2 id="location-title">มาเจอกันที่ไหน?</h2>

      <div className="landing-location__grid">
        <div className="landing-location__info">
          <h3>{venue.name}</h3>
          <p className="landing-location__place">{venue.place}</p>
          <dl className="landing-location__facts">
            <div><dt>ที่อยู่</dt><dd>{venue.address || "รอประกาศ"}</dd></div>
            <div><dt>วันเข้าค่าย</dt><dd>{rangeText(phases.camp)}</dd></div>
          </dl>
          <a className="landing-button landing-button--primary" href={mapsUrl} target="_blank" rel="noopener noreferrer">
            เปิดใน Google Maps<span className="sr-only"> (เปิดแท็บใหม่)</span>
          </a>
        </div>
        <div className="landing-location__map">
          <iframe src={embedUrl} title={`แผนที่ ${venue.name} ${venue.place}`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
        </div>
      </div>

      <div className="landing-travel">
        <h3>วิธีการเดินทาง</h3>
        <p>กดเลือกวิธีที่สะดวกเพื่อดูเส้นทางมา ม.เกษตร บางเขน</p>
        <ul className="landing-travel__list">
          {venue.travel.map((item) => (
            <li key={item.id}>
              <button className="landing-travel__item" type="button" aria-haspopup="dialog" onClick={() => open(item)}>
                <span className="landing-travel__icon"><Icon name={item.id} /></span>
                <span className="landing-travel__text"><strong>{item.title}</strong><small>{item.hint}</small></span>
                <span className="landing-travel__more">ดูรายละเอียด</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* คลิกพื้นหลังนอกหน้าต่างหรือกด Esc เพื่อปิดได้ */}
      <dialog ref={dialog} className="landing-dialog" aria-labelledby="travel-title" onClick={(e) => e.target === e.currentTarget && close()}>
        {mode && (
          <div className="landing-dialog__box">
            <div className="landing-dialog__head">
              <span className="landing-travel__icon"><Icon name={mode.id} /></span>
              <h3 id="travel-title">วิธีการเดินทางด้วย{/^[A-Z]/.test(mode.title) && " "}{mode.title}</h3>
              <button className="landing-dialog__close" type="button" onClick={close} aria-label="ปิดข้อมูลการเดินทาง"><Icon name="close" /></button>
            </div>
            <div className="landing-dialog__body">
              <div className="landing-routes">
                {mode.routes.map((route) => <Route key={route.tag + route.title} route={route} to={venue.mapQuery} byCar={route.tag === "แท็กซี่"} />)}
              </div>
              <div className="landing-dialog__actions">
                <a className="landing-button landing-button--outline" href={openChat.url} target="_blank" rel="noopener noreferrer">ถามพี่ ๆ ใน LINE<span className="sr-only"> (เปิดแท็บใหม่)</span></a>
                <a className="landing-button landing-button--primary" href={mapsUrl} target="_blank" rel="noopener noreferrer">ดูแผนที่อาคาร<span className="sr-only"> (เปิดแท็บใหม่)</span></a>
              </div>
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}

function Route({ route, to, byCar }: { route: TravelRoute; to: string; byCar: boolean }) {
  const { tag, title, lines, steps, facts, from } = route;
  return (
    <article className="landing-route">
      <span className="landing-route__tag">{tag}</span>
      <h4>{title}</h4>
      {lines && <ul className="landing-route__lines" aria-label="สายรถเมล์">{lines.map((line) => <li key={line}>{line}</li>)}</ul>}
      <ol className="landing-route__steps">
        {steps.map(([label, text]) => <li key={label}><strong>{label}</strong>{text}</li>)}
      </ol>
      {facts && <dl className="landing-route__facts">{facts.map(([label, text]) => <div key={label}><dt>{label}</dt><dd>{text}</dd></div>)}</dl>}
      {from && (
        <a
          className="landing-route__map"
          href={`https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(from)}&destination=${encodeURIComponent(to)}&travelmode=${byCar ? "driving" : "transit"}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          ดูเส้นทางใน Google Maps<span className="sr-only"> จาก{from} (เปิดแท็บใหม่)</span>
        </a>
      )}
    </article>
  );
}

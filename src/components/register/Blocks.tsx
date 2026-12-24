import type { Block } from "@/form";

/** เนื้อหาโจทย์เหนือช่องตอบ ลิงก์เปิดแท็บใหม่เสมอ น้องจะได้ไม่หลุดจากใบสมัคร */
export function Blocks({ blocks }: { blocks: Block[] }) {
  return <div className="blocks">{blocks.map((b, i) => <BlockView key={i} block={b} />)}</div>;
}

function BlockView({ block: b }: { block: Block }) {
  switch (b.kind) {
    case "image":
      // ใช้ img ธรรมดา เพราะ next/image บีบอัดไฟล์ใหม่ น้องที่บันทึกรูปจากหน้านี้จะไม่ได้ข้อมูลที่ซ่อนอยู่
      // eslint-disable-next-line @next/next/no-img-element
      return <img src={b.src} alt={b.alt} width={b.width} height={b.height} />;
    case "link":
      // ไฟล์ในเว็บเราเอง โหลดลงเครื่องเลย ไม่ต้องเปิดแท็บ
      if (b.href.startsWith("/")) return <a className="btn btn--quiet" href={b.href} download>{b.label}</a>;
      return b.href ? (
        <a className="btn btn--quiet" href={b.href} target="_blank" rel="noopener noreferrer">
          {b.label}
          <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" role="img" aria-label="เปิดในแท็บใหม่"><path d="M8 4H4v12h12v-4M11 3h6v6M17 3l-8 8" /></svg>
        </a>
      ) : (
        <p className="blocks__pending">{b.label}: ไฟล์ยังไม่พร้อม พี่ๆ กำลังเตรียมให้</p>
      );
    case "list": {
      const List = b.ordered ? "ol" : "ul";
      return (
        <section>
          {b.title && <h2>{b.title}</h2>}
          <List>{b.items.map((t) => <li key={t}>{t}</li>)}</List>
        </section>
      );
    }
    case "criteria":
      return (
        <section className="criteria" lang="en">
          <h2>{b.title}</h2>
          <dl>{b.rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        </section>
      );
    case "hint":
      return <p className="blocks__hint"><strong>คำใบ้</strong>{b.text}</p>;
    case "text":
      return <p>{b.text}</p>;
    default:
      return <p className={`blocks__${b.kind}`}>{b.text}</p>;
  }
}

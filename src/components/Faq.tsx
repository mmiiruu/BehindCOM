import { camp } from "@/content";

/** คำถามที่พบบ่อย ใช้ details/summary ของเบราว์เซอร์ เปิดปิดได้แม้ JS ยังไม่โหลด คำถามแก้ได้ที่ src/content.ts */
export function Faq() {
  return (
    <section className="landing-section landing-faq" id="faq" aria-labelledby="faq-title">
      <div className="landing-faq__intro">
        <p className="landing-eyebrow">คำถามที่พบบ่อย</p>
        <h2 id="faq-title">สงสัยอะไร<br /><span>ถามได้เลย</span></h2>
        <p>รวมคำถามที่น้อง ๆ ถามกันบ่อยเกี่ยวกับการสมัครและการเข้าค่าย</p>
        <div className="landing-faq__more">
          <strong>ยังไม่เจอคำตอบ?</strong>
          <span>ทักมาถามพี่ ๆ ใน LINE OpenChat ได้เลย</span>
          <a className="landing-button landing-button--outline" href={camp.openChat.url} target="_blank" rel="noopener noreferrer">
            ถามพี่ ๆ ใน LINE <span aria-hidden="true">↗</span><span className="sr-only"> (เปิดแท็บใหม่)</span>
          </a>
        </div>
      </div>
      <div className="landing-faq__list">
        {camp.faq.map((item, index) => (
          <details className="landing-faq__item" key={item.q} open={index === 0}>
            <summary>
              <span className="landing-faq__num" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
              <span className="landing-faq__q">{item.q}</span>
              <span className="landing-faq__icon" aria-hidden="true" />
            </summary>
            <p>{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

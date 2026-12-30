import { camp } from "@/content";

/** คำถามที่พบบ่อย ใช้ details/summary ของเบราว์เซอร์ เปิดปิดได้แม้ JS ยังไม่โหลด คำถามแก้ได้ที่ src/content.ts */
export function Faq() {
  return (
    <section className="landing-section landing-faq" id="faq" aria-labelledby="faq-title">
      <div>
        <h2 id="faq-title">สงสัยอะไร<br />ถามได้เลย</h2>
        <p className="landing-section__sub">รวมคำถามที่น้อง ๆ ถามกันบ่อยเกี่ยวกับการสมัครและการเข้าค่าย</p>
        <div className="landing-faq__more">
          <strong>ยังไม่เจอคำตอบ?</strong>
          <span>ทักมาถามพี่ ๆ ใน LINE OpenChat ได้เลย</span>
          <a className="landing-button landing-button--outline" href={camp.openChat.url} target="_blank" rel="noopener noreferrer">
            ถามพี่ ๆ ใน LINE<span className="sr-only"> (เปิดแท็บใหม่)</span>
          </a>
        </div>
      </div>
      <div>
        {camp.faq.map((item, index) => (
          <details className="landing-faq__item" key={item.q} open={index === 0}>
            <summary>
              {item.q}
              <span className="landing-faq__icon" aria-hidden="true" />
            </summary>
            <p>{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

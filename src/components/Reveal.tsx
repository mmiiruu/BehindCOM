"use client";

import { useEffect } from "react";

const TARGETS = [
  ".landing-section__head",
  ".landing-about__copy",
  ".landing-about__visual",
  ".landing-track",
  ".landing-timeline__list li",
  ".landing-faq__intro",
  ".landing-faq__item",
  ".landing-location__card",
  ".landing-location__map",
  ".landing-travel__list li",
  ".landing-contact__intro",
  ".landing-contact__links a",
].join(", ");

/**
 * ค่อยๆ แสดงแต่ละส่วนเมื่อเลื่อนมาถึง ของในพี่น้องเดียวกันขึ้นไล่กันทีละชิ้น
 * ถ้า JS ไม่ทำงานหรือผู้ใช้ปิด animation ทุกอย่างยังอ่านได้ตามปกติ
 */
export function Reveal() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const done = (el: Element) => window.setTimeout(() => el.classList.remove("reveal", "is-visible"), 1200);
    const seen = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) {
          if (!isIntersecting) continue;
          target.classList.add("is-visible");
          seen.unobserve(target);
          done(target);
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
    );
    document.querySelectorAll<HTMLElement>(TARGETS).forEach((el) => {
      // ของที่อยู่บนจอตั้งแต่แรกไม่ต้องซ่อน ไม่งั้นจะกะพริบ
      if (el.getBoundingClientRect().top < window.innerHeight) return;
      const siblings = el.parentElement ? Array.from(el.parentElement.children) : [];
      el.style.setProperty("--reveal-i", String(Math.min(siblings.indexOf(el), 6)));
      el.classList.add("reveal");
      seen.observe(el);
    });
    return () => seen.disconnect();
  }, []);
  return null;
}

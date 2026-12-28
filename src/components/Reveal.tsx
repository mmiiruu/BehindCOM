"use client";

import { useEffect } from "react";

const TARGETS =
  ".about__title, .about__body, .about__art, .eyebrow, .activity__title, .activity__leads, .carousel__controls, .carousel, .timeline__head, .phase, .footer__box > *";

/** ค่อยๆ แสดงแต่ละส่วนเมื่อเลื่อนมาถึง ถ้า JS ไม่ทำงานทุกอย่างยังอ่านได้ตามปกติ */
export function Reveal() {
  useEffect(() => {
    const seen = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) {
          if (!isIntersecting) continue;
          target.classList.add("is-visible");
          seen.unobserve(target);
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -40px 0px" },
    );
    document.querySelectorAll(TARGETS).forEach((el) => {
      el.classList.add("reveal");
      seen.observe(el);
    });
    return () => seen.disconnect();
  }, []);
  return null;
}

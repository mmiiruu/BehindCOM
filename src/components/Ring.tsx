"use client";

import { useEffect, useRef } from "react";

/*
 * วงกลมที่โดนแฮก: ถูกหั่นเป็นแถบแล้วเลื่อนไม่ตรงกัน บางส่วนแตกเป็นบล็อก
 *   whole  0 = พังเต็มที่, 1 = วงกลมสมบูรณ์ เปลี่ยนค่าแล้ววงจะกระตุกแล้วซ่อมตัวเอง
 *   rising โผล่ขึ้นมาครึ่งวงจากขอบล่าง แทนที่จะอยู่กลางกล่อง
 *   behind ถ้ามี วงจะอยู่หลังข้อความนี้ และเว้นช่องให้อ่านออก (CSS selector)
 *
 * ตั้งใจให้เบา: ภาพอยู่นิ่ง วาดใหม่เฉพาะตอนกระตุก ครั้งละไม่ถึงวินาที ไม่มี loop ค้างไว้
 */
type Props = { whole?: number; rising?: boolean; behind?: string };

const TICK = 70;

/** สุ่มแบบได้ค่าเดิมทุกครั้ง วงจะพังหน้าตาเดียวกันเสมอ */
const rand = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** แถบแนวนอน ความสูงไม่เท่ากัน หน่วยเป็นเท่าของรัศมี นับจากกลางวง */
const strips = (() => {
  const out: { y: number; h: number; off: number }[] = [];
  for (let y = -1.1, i = 0; y < 1.1; i++) {
    const h = 0.035 + rand(i) ** 2 * 0.22;
    const big = rand(i + 40);
    out.push({ y, h, off: big > 0.45 ? (rand(i + 80) - 0.5) * (big > 0.8 ? 0.62 : 0.2) : 0 });
    y += h;
  }
  return out;
})();

function start(canvas: HTMLCanvasElement, want: { current: number }, rising: boolean, behind?: string) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const fine = matchMedia("(hover: hover) and (pointer: fine)");
  const art = document.createElement("canvas");
  const ghost = document.createElement("canvas");
  let dpr = 1, cx = 0, cy = 0, r = 0, holes: number[][] = [];
  let whole = want.current, burst = 0, timer = 0, seen = false, hotY = 0, hot = 0;

  /** วาดวงเก็บไว้ครั้งเดียว ตอนกระตุกแค่หยิบมาเลื่อนทีละแถบ */
  const build = () => {
    const css = getComputedStyle(canvas);
    const R = r * dpr, W = Math.ceil(R * 3.4), H = Math.ceil(R * 2.2);
    if (R < 1) return;
    for (const [c, color] of [[art, css.color], [ghost, css.getPropertyValue("--ghost")]] as const) {
      c.width = W;
      c.height = H;
      const g = c.getContext("2d")!;
      g.translate(W / 2, H / 2);
      g.strokeStyle = g.fillStyle = color;
      g.lineWidth = R * 0.17;
      g.beginPath();
      g.arc(0, 0, R * 0.9, 0, 7);
      g.stroke();
      g.lineWidth = Math.max(1, R * 0.008);
      g.beginPath();
      g.arc(0, 0, R * 0.7, 0, 7);
      g.stroke();

      // บล็อกที่หลุดหายไป และบางชิ้นกระเด็นออกข้าง
      const cell = Math.max(3, Math.round(R * 0.045)), n = Math.ceil(R / cell), hurt = 1 - whole;
      const flying: number[][] = [];
      for (let j = -n; j <= n; j++)
        for (let i = -n; i <= n; i++) {
          const a = Math.atan2(j, i), d = (Math.hypot(i, j) * cell) / R;
          if (d < 0.62 || d > 1.06) continue;
          const wound = Math.max(0, Math.sin(a * 2 + 0.5)) ** 2 * 0.75 + Math.max(0, Math.sin(a * 3 - 1.9)) ** 6 * 0.5;
          const k = (i + 60) * 131 + j + 60;
          // ก้อนใหญ่หายพร้อมกัน ขอบก้อนค่อยแตกเป็นเม็ด
          const lump = rand(Math.floor((i + 60) / 3) * 17 + Math.floor((j + 60) / 2) * 71);
          if (wound * hurt < lump * 0.7 + rand(k) * 0.3) continue;
          g.clearRect(i * cell, j * cell, cell, cell);
          if (rand(k + 9) < 0.3) flying.push([i + Math.sign(i) * Math.round(rand(k + 5) ** 2 * 13 + 2), j, rand(k + 3) < 0.4 ? 2 : 1]);
        }
      for (const [i, j, w] of flying) g.fillRect(i * cell, j * cell, cell * w, cell);
    }
  };

  const paint = () => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (r < 1 || !art.width) return;
    const w = r * 3.4, hurt = 1 - whole;
    const put = (img: HTMLCanvasElement, y: number, h: number, dx: number) =>
      ctx.drawImage(img, 0, (y + 1.1) * r * dpr, img.width, h * r * dpr, cx - w / 2 + dx, cy + y * r, w, h * r);
    for (const s of strips) {
      let dx = s.off * hurt;
      if (burst > 0 && Math.random() < 0.4) dx += (Math.random() - 0.5) * 0.34;
      const near = hot > 0 ? Math.max(0, 1 - Math.abs(s.y + s.h / 2 - hotY) / 0.3) : 0;
      if (near && Math.random() < 0.8) dx += (Math.random() - 0.5) * 0.5 * near;
      const h = Math.min(s.h, 1.1 - s.y);
      if (dx) put(ghost, s.y, h, -dx * r * 0.55);
      put(art, s.y, h, dx * r);
    }
    for (const [x, y, hw, hh] of holes) ctx.clearRect(x, y, hw, hh);
  };

  const measure = () => {
    const box = canvas.getBoundingClientRect();
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(box.width * dpr);
    canvas.height = Math.round(box.height * dpr);
    holes = [];
    cx = box.width / 2;
    if (rising) {
      r = Math.min(box.height * 0.92, box.width * 0.42);
      cy = box.height;
    } else {
      cy = box.height / 2;
      r = Math.min(cy * 0.86, box.width * 0.4);
    }
    const text = behind && document.querySelector(behind);
    if (text) {
      const t = text.getBoundingClientRect();
      cy = t.top + t.height / 2 - box.top;
      cx = box.width * (box.width > 900 ? 0.6 : 0.5);
      const foot = text.nextElementSibling?.getBoundingClientRect().top ?? box.bottom;
      r = Math.min(cy - 12, foot - box.top - cy - 12, box.width * 0.44);
      for (const line of text.children) {
        const l = line.getBoundingClientRect();
        const pad = l.height * 0.12;
        holes.push([l.left - box.left - pad, l.top - box.top, l.width + pad * 2, l.height]);
      }
    }
    build();
    paint();
  };

  const tick = () => {
    timer = 0;
    if (!seen || document.hidden) return;
    const gap = want.current - whole;
    if (gap) {
      whole = Math.abs(gap) < 0.04 ? want.current : whole + gap * 0.3;
      build();
      burst = Math.max(burst, 2);
    }
    if (burst > 0) burst--;
    if (hot > 0) hot--;
    paint();
    if (burst > 0 || hot > 0 || want.current !== whole) timer = window.setTimeout(tick, TICK);
    else if (whole < 1 && !still.matches) timer = window.setTimeout(hit, 1800 + Math.random() * 3200);
  };
  const run = () => {
    clearTimeout(timer);
    tick();
  };
  const hit = () => {
    burst = 4 + Math.floor(Math.random() * 6);
    run();
  };
  const sync = () => {
    if (still.matches) {
      clearTimeout(timer);
      burst = hot = 0;
      whole = want.current;
      build();
      paint();
    } else hit();
  };
  const move = (e: PointerEvent) => {
    if (!seen || !fine.matches || still.matches) return;
    const box = canvas.getBoundingClientRect();
    const x = (e.clientX - box.left - cx) / r, y = (e.clientY - box.top - cy) / r;
    if (Math.hypot(x, y) > 1.1) return;
    hotY = y;
    const idle = hot <= 0 && burst <= 0;
    hot = 4;
    if (idle) run();
  };

  const ro = new ResizeObserver(measure);
  ro.observe(canvas);
  document.fonts.ready.then(measure);
  const io = new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    if (seen) sync();
    else clearTimeout(timer);
  });
  io.observe(canvas);
  const wake = () => { if (!document.hidden && seen) sync(); };
  addEventListener("pointermove", move, { passive: true });
  document.addEventListener("visibilitychange", wake);
  still.addEventListener("change", wake);

  return {
    sync,
    stop() {
      clearTimeout(timer);
      seen = false;
      ro.disconnect();
      io.disconnect();
      removeEventListener("pointermove", move);
      document.removeEventListener("visibilitychange", wake);
      still.removeEventListener("change", wake);
    },
  };
}

export function Ring({ whole = 0, rising = false, behind }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const want = useRef(whole);
  const view = useRef<ReturnType<typeof start>>(null);

  useEffect(() => {
    view.current = start(ref.current!, want, rising, behind);
    return () => view.current?.stop();
  }, [rising, behind]);

  useEffect(() => {
    if (want.current === whole) return;
    want.current = whole;
    view.current?.sync();
  }, [whole]);

  return <canvas ref={ref} className="hacked" aria-hidden="true" />;
}

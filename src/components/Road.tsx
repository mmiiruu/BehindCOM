"use client";

import { useEffect, useRef } from "react";

/*
 * ถนนไปหาเช้า วาดด้วย shader ลงบน canvas ที่เต็มกล่องแม่ ท้องฟ้าโปร่งใส ใช้สีพื้นของหน้า
 *   day     0 = กลางดึก, 1 = เช้าแล้ว
 *   travel  ขับมาไกลแค่ไหน เปลี่ยนค่าแล้วรถจะวิ่งไปถึงเอง
 *   scroll  เลื่อนจอแล้ววิ่งไปข้างหน้าด้วย
 *   melt    ขอบล่างกลืนไปกับพื้นของช่วงถัดไป
 * วาดเฉพาะตอนมีอะไรขยับ พอรถจอดแล้วหยุดวาด ไม่กินเครื่อง
 */
type Props = { day?: number; travel?: number; scroll?: boolean; melt?: boolean };

const VERT = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const LAMPS = 24;
const FRAG = `#version 300 es
#define LAMPS ${LAMPS}
precision highp float;
uniform vec2 uRes;
uniform float uGo, uDay, uMelt, uYaw, uLens;
uniform vec3 uEye, uLamps[LAMPS];
uniform vec3 uMidnight, uNightC, uDusk, uIndigo, uDawn, uInk;
out vec4 color;

const float FAR = 150.0;
const float HALF = 1.9;
const float TOP = 8.4;

float bend(float z) { return 7.0 * sin(z * 0.031) + 3.2 * sin(z * 0.071 + 1.3); }
float rise(float z) { return 1.0 * sin(z * 0.052 + 0.6) + 0.5 * sin(z * 0.119); }

float land(vec2 p) {
  float off = abs(p.x - bend(p.y));
  float away = smoothstep(HALF * 1.25, 17.0, off);
  float hill = 2.6 + 2.1 * sin(p.x * 0.17 + 1.6 * sin(p.y * 0.061)) + 1.5 * sin(p.y * 0.13 + p.x * 0.09)
             + 0.6 * sin(p.x * 0.43 - p.y * 0.31);
  return rise(p.y) + away * hill - 0.14 * smoothstep(HALF, HALF * 1.3, off) * (1.0 - away);
}

// เส้นที่คมตอนใกล้ และจางแทนที่จะกะพริบตอนไกล
float stripe(float d, float w, float px) {
  return clamp((w + px * 0.5 - d) / px, 0.0, 1.0) * min(1.0, w * 2.0 / px);
}

void main() {
  vec2 uv = (gl_FragCoord.xy * 2.0 - uRes) / uRes.y;
  float horizon = 0.42, lens = uLens, yaw = uYaw;
  vec3 eye = uEye;
  vec3 ray = normalize(vec3(uv.x, uv.y - horizon, lens));
  ray.xz = mat2(cos(yaw), -sin(yaw), sin(yaw), cos(yaw)) * ray.xz;

  float t = 0.6, last = 0.6;
  bool hit = false, clear = false;
  for (int i = 0; i < 80; i++) {
    vec3 p = eye + ray * t;
    float gap = p.y - land(p.xz);
    if (gap < 0.0) { hit = true; break; }
    // สูงพ้นยอดเขาแล้ว ไม่มีทางชนพื้นอีก
    if (ray.y > 0.0 && p.y > TOP) { clear = true; break; }
    last = t;
    t += max(gap * 0.55, 0.035 + t * 0.019);
    if (t > FAR) { clear = true; break; }
  }
  // เฉียดพื้นจนหมดรอบ ถือว่าถึงพื้นแล้ว ไม่งั้นเขาไกลๆ จะขาดเป็นเศษลอย
  if (!clear) hit = true;
  if (hit) {
    float a = last, b = t;
    for (int i = 0; i < 5; i++) {
      float m = 0.5 * (a + b);
      vec3 p = eye + ray * m;
      if (p.y < land(p.xz)) b = m; else a = m;
    }
    t = b;
  } else t = FAR;

  // แสงเช้าที่ขอบฟ้า ตรงปลายถนน
  vec2 goal = vec2((bend(uGo + 60.0) - eye.x) / 60.0 - tan(yaw), 0.02) * lens;
  vec2 sky = vec2(uv.x, uv.y - horizon) - goal;
  float band = exp(-max(sky.y, 0.0) * mix(5.5, 2.6, uDay)) * exp(-sky.x * sky.x * mix(0.55, 0.16, uDay));
  vec3 glow = mix(mix(uIndigo, uDawn, 0.35 + 0.5 * band), uInk, uDay * (0.35 + 0.5 * band));
  float lift = band * mix(0.85, 0.9, uDay);
  float sun = smoothstep(0.135, 0.125, length(sky - vec2(0.0, 0.07))) * smoothstep(0.35, 0.9, uDay);
  glow = mix(glow, uInk, sun);
  lift = max(lift, sun);
  vec4 sum = vec4(glow * lift, lift);

  if (hit) {
    vec3 p = eye + ray * t;
    float off = p.x - bend(p.z);
    float px = t / (lens * uRes.y * 0.5);
    float e = 0.06 + t * 0.01;
    float y = land(p.xz);
    vec3 n = normalize(vec3(y - land(p.xz + vec2(e, 0.0)), e, y - land(p.xz + vec2(0.0, e))));
    float moon = clamp(dot(n, normalize(vec3(-0.55, 0.6, 0.25))), 0.0, 1.0);

    vec3 ground = mix(mix(uMidnight, uDusk, moon * 1.1), mix(uIndigo, uDawn, 0.1 + moon * 0.75), uDay);
    // เส้นชั้นความสูงแบบแผนที่
    float steps = y * 1.5;
    float w = max(1.5 * px * length(n.xz) / n.y / max(abs(dot(n, ray)), 0.04), 0.001);
    float topo = (1.0 - smoothstep(0.0, 1.5, abs(fract(steps - 0.5) - 0.5) / w)) * (1.0 - smoothstep(0.25, 0.7, w));
    topo *= smoothstep(HALF * 1.3, HALF * 2.6, abs(off));
    ground = mix(ground, mix(uDawn, uInk, uDay), topo * mix(0.42, 0.38, uDay));

    vec3 tar = mix(mix(uMidnight, uNightC, 0.8), mix(uDusk, uIndigo, 0.35), uDay);
    float on = clamp((HALF - abs(off)) / max(px, 0.02) + 0.5, 0.0, 1.0);
    vec3 c = mix(ground, tar, on);
    float lines = stripe(abs(abs(off) - HALF * 0.88), 0.045, px);
    float run = px * t / 2.1;
    float dash = mix(smoothstep(0.0, 0.04, fract(p.z * 0.17)) * smoothstep(0.5, 0.46, fract(p.z * 0.17)), 0.48, clamp(run * 0.17, 0.0, 1.0));
    lines = max(lines, stripe(abs(off), 0.065, px) * dash);
    c = mix(c, uInk, lines * 0.92);

    // ระยะไกลกลืนเข้ากับแสงขอบฟ้า
    float fog = 1.0 - exp(-pow(t / 74.0, 2.0) * 1.3);
    vec3 haze = mix(mix(uNightC, uIndigo, 0.75), mix(uDawn, uInk, 0.35), uDay);
    c = mix(c, haze, fog);
    float solid = 1.0 - smoothstep(FAR * 0.72, FAR * 0.98, t);
    sum = mix(sum, vec4(c, 1.0), solid);
  }

  // ไฟนำทางสองข้างถนน
  float lamp = 0.0;
  for (int i = 0; i < LAMPS; i++) {
    vec3 q = uLamps[i];
    if (q.z < 1.0 || t < q.z - 1.2) continue;
    float r = length(uv - q.xy) * q.z;
    if (r > 1.0) continue;
    float near = smoothstep(1.0, 4.0, q.z) * exp(-q.z * 0.016);
    lamp += (smoothstep(0.1, 0.05, r) + 0.2 * exp(-r * r * 6.0)) * near;
  }
  lamp = min(lamp, 1.0) * mix(1.0, 0.75, uDay);
  sum = mix(sum, vec4(uInk, 1.0), lamp);

  float bottom = smoothstep(0.0, 0.3, gl_FragCoord.y / uRes.y);
  sum *= mix(1.0, bottom, uMelt) * smoothstep(1.0, 0.8, gl_FragCoord.y / uRes.y);
  float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
  color = vec4(sum.rgb + grain / 255.0 * sum.a, sum.a);
}`;

/** ระยะที่รถไหลต่อเองตอนเปิดหน้า แล้วค่อยๆ จอด */
const COAST = 14;
const UNIFORMS = ["uRes", "uGo", "uDay", "uMelt", "uYaw", "uLens", "uEye", "uLamps"] as const;
const COLORS = { uMidnight: "midnight", uNightC: "night", uDusk: "dusk", uIndigo: "indigo", uDawn: "dawn", uInk: "ink" };

// เส้นทางเดียวกับใน shader คิดครั้งเดียวต่อภาพ แทนที่จะคิดซ้ำทุกจุดบนจอ
const bend = (z: number) => 7 * Math.sin(z * 0.031) + 3.2 * Math.sin(z * 0.071 + 1.3);
const rise = (z: number) => Math.sin(z * 0.052 + 0.6) + 0.5 * Math.sin(z * 0.119);

/** จำนวนจุดที่วาดต่อภาพ ไม่ว่าจอจะใหญ่แค่ไหน */
const BUDGET = 760_000;

function start(canvas: HTMLCanvasElement, want: { current: { day: number; travel: number } }, scroll: boolean, melt: boolean) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, premultipliedAlpha: true });
  if (!gl) return null;
  const prog = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error("Road:", gl.getShaderInfoLog(s));
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);

  const u = Object.fromEntries(UNIFORMS.map((n) => [n, gl.getUniformLocation(prog, n)]));
  const css = getComputedStyle(document.documentElement);
  for (const [name, token] of Object.entries(COLORS)) {
    const hex = css.getPropertyValue(`--color-${token}`).trim().replace("#", "");
    gl.uniform3fv(gl.getUniformLocation(prog, name), [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255));
  }
  gl.uniform1f(u.uMelt, melt ? 1 : 0);

  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const fine = matchMedia("(hover: hover) and (pointer: fine)");
  let frame = 0, last = 0, seen = false, slow = 0;
  let quality = 1;
  let light = want.current.day, gone = want.current.travel, coast = 0, pushed = scroll ? scrollY : 0;
  const look = { x: 0, tx: 0 };
  const lamps = new Float32Array(LAMPS * 3);

  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const scale = Math.min(1.5, Math.sqrt(BUDGET / Math.max(w * h, 1))) * quality;
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  const draw = (now: number) => {
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016;
    // เครื่องช้า ลดความละเอียดลงแทนที่จะปล่อยให้กระตุก
    if (last && now - last > 24 && now - last < 300) slow++;
    else slow = Math.max(0, slow - 0.5);
    if (slow > 8 && quality > 0.5) { quality *= 0.75; slow = 0; resize(); }
    last = now;
    const k = (rate: number) => (still.matches ? 1 : 1 - Math.exp(-rate * dt));
    light += (want.current.day - light) * k(2);
    gone += (want.current.travel - gone) * k(1.8);
    if (scroll) pushed += (scrollY - pushed) * k(6);
    if (!still.matches) coast += (COAST - coast) * k(0.9);
    look.x += (look.tx - look.x) * k(2.5);
    const go = 8 + coast + gone + (still.matches ? 0 : pushed * 0.035);
    const yaw = ((bend(go + 20) - bend(go)) / 20) * 0.75 + look.x * 0.05;
    const lens = 1.5 * Math.min(1, 0.55 + (canvas.width / canvas.height) * 0.35);
    const eye = [bend(go) + look.x * 0.7, rise(go + 1.5) + 2.1, go];
    const cos = Math.cos(yaw), sin = Math.sin(yaw), first = Math.ceil((go + 2.5) / 6) * 6;
    for (let i = 0; i < LAMPS; i++) {
      const z = first + (i >> 1) * 6;
      const x = bend(z) + (i % 2 ? 1 : -1) * 2.318 - eye[0], y = rise(z) + 0.5 - eye[1], far = z - go;
      const depth = sin * x + cos * far;
      lamps.set([((cos * x - sin * far) / depth) * lens, (y / depth) * lens + 0.42, depth], i * 3);
    }
    gl.uniform2f(u.uRes, canvas.width, canvas.height);
    gl.uniform1f(u.uGo, go);
    gl.uniform1f(u.uYaw, yaw);
    gl.uniform1f(u.uLens, lens);
    gl.uniform3fv(u.uEye, eye);
    gl.uniform3fv(u.uLamps, lamps);
    gl.uniform1f(u.uDay, light);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return Math.abs(want.current.day - light) > 0.002 || Math.abs(want.current.travel - gone) > 0.02
      || COAST - coast > 0.02 || (scroll && Math.abs(scrollY - pushed) > 0.5) || Math.abs(look.tx - look.x) > 0.002;
  };
  const loop = (now: number) => {
    frame = 0;
    if (!seen || document.hidden) return;
    if (draw(now) && !still.matches) frame = requestAnimationFrame(loop);
  };
  const wake = () => {
    if (frame) return;
    last = 0;
    frame = requestAnimationFrame(loop);
  };
  const move = (e: PointerEvent) => {
    if (!fine.matches || still.matches) return;
    look.tx = (e.clientX / innerWidth) * 2 - 1;
    wake();
  };

  const ro = new ResizeObserver(() => { resize(); wake(); });
  ro.observe(canvas);
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); });
  io.observe(canvas);
  addEventListener("pointermove", move, { passive: true });
  if (scroll) addEventListener("scroll", wake, { passive: true });
  document.addEventListener("visibilitychange", wake);
  still.addEventListener("change", wake);

  return {
    wake,
    stop() {
      cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
      removeEventListener("pointermove", move);
      removeEventListener("scroll", wake);
      document.removeEventListener("visibilitychange", wake);
      still.removeEventListener("change", wake);
    },
  };
}

export function Road({ day = 0, travel = 0, scroll = false, melt = false }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const want = useRef({ day, travel });
  const view = useRef<ReturnType<typeof start>>(null);

  useEffect(() => {
    view.current = start(ref.current!, want, scroll, melt);
    return () => view.current?.stop();
  }, [scroll, melt]);

  useEffect(() => {
    want.current = { day, travel };
    view.current?.wake();
  }, [day, travel]);

  return <canvas ref={ref} className="road" aria-hidden="true" />;
}

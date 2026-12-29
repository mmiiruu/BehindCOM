/*
 * ข้อความและกำหนดการของเว็บอยู่ในไฟล์นี้ที่เดียว (คำถามในฟอร์มอยู่ที่ src/form.ts)
 * วันที่ในไฟล์นี้ใช้แสดงผลเท่านั้น การเปิดปิดรับสมัครและประกาศผลจริงตั้งที่ /admin/settings
 */

export type Track = {
  id: "ai" | "web" | "game" | "iot" | "cyber";
  title: string;
  /** คำอธิบายข้างการ์ด ให้ยาวไม่เกิน 3 บรรทัดบนจอใหญ่ ปุ่มด้านล่างจะได้ไม่ขยับ */
  lead: string;
  image: string;
};

export type Phase = {
  title: string;
  /** ชื่อเต็มในหน้าโปรไฟล์ ถ้าไม่ใส่จะใช้ title */
  fullTitle?: string;
  /** วันแรกและวันสุดท้าย (ค.ศ.) */
  start: string;
  end: string;
};

const phases = {
  apply: { title: "เปิดรับสมัคร", start: "2027-01-03", end: "2027-01-24" },
  announce: { title: "ประกาศผล", start: "2027-02-11", end: "2027-02-11" },
  confirm: { title: "ยืนยันสิทธิ์", start: "2027-02-11", end: "2027-02-13" },
  reserve: { title: "ยืนยันสำรอง", fullTitle: "ยืนยันสิทธิ์ตัวสำรอง", start: "2027-02-14", end: "2027-02-16" },
  camp: { title: "เข้าค่าย", start: "2027-02-20", end: "2027-02-22" },
} satisfies Record<string, Phase>;

const tracks: Track[] = [
  {
    id: "ai",
    title: "AI",
    lead: "ไขความลับว่า AI เรียนรู้จากข้อมูลได้อย่างไร แล้วลองเทรนโมเดลจดจำรูปภาพด้วยตัวเองแบบไม่ต้องเขียนโค้ดยาก พร้อมชวนคิดว่าจะใช้ AI อย่างรู้ทันและสร้างสรรค์ได้อย่างไร",
    image: "/images/tracks/ai.webp",
  },
  {
    id: "web",
    title: "WEB DEV",
    lead: "รู้จักเบื้องหลังเว็บไซต์ที่เราใช้ทุกวัน ลองจัดหน้าตาด้วย HTML และ CSS ใส่ลูกเล่นด้วย JavaScript แล้วสร้างเว็บแรกของตัวเองที่เปิดให้เพื่อนๆ เข้าชมได้จริง",
    image: "/images/tracks/webdev.webp",
  },
  {
    id: "game",
    title: "GAME DEV",
    lead: "เปลี่ยนไอเดียให้กลายเป็นเกมที่เล่นได้จริง ออกแบบตัวละคร ด่าน และกติกา แล้วเขียนโค้ดให้ทุกอย่างขยับ ก่อนเปิดให้เพื่อนต่างบ้านมาลองเล่นในวันโชว์ผลงาน",
    image: "/images/tracks/gamedev.webp",
  },
  {
    id: "iot",
    title: "IOT",
    lead: "เมื่อโค้ดออกไปขยับโลกจริง ลองต่อวงจรกับบอร์ดไมโครคอนโทรลเลอร์ อ่านค่าจากเซนเซอร์ สั่งไฟและมอเตอร์ให้ทำงาน แล้วเชื่อมทุกอย่างเข้ากับอินเทอร์เน็ตเพื่อควบคุมผ่านมือถือ",
    image: "/images/tracks/iot.webp",
  },
  {
    id: "cyber",
    title: "CYBER SECURITY",
    lead: "สวมบทแฮกเกอร์สายขาว ฝึกไขปริศนาแบบ CTF ถอดรหัสลับ และตามหาช่องโหว่ที่ซ่อนอยู่ พร้อมเรียนรู้วิธีปกป้องบัญชีและข้อมูลส่วนตัวจากภัยออนไลน์รอบตัวเรา",
    image: "/images/tracks/cyber.webp",
  },
];

export const camp = {
  name: "หลังจอ COMSCI",
  nameEn: "Lhangjor",
  description: "หลังจอ COMSCI — เปิดโลกการเรียนรู้ ค้นหาตัวตนที่ใช่ ค่ายสำหรับน้องๆ มัธยมปลายที่อยากลองสายเทคโนโลยี",

  /** เปลี่ยนเป็นลิงก์ Google Form ได้ เช่น "https://forms.gle/xxxx" */
  applyUrl: "/register",

  tagline: "เปิดโลกการเรียนรู้ ค้นหาตัวตนที่ใช่ไปกับ",

  phases,
  tracks,

  openChat: {
    title: "กลุ่ม LINE OPEN CHAT (ติดต่อ & สอบถาม) - ช่วงรับสมัคร / ก่อนยืนยันสิทธิ์",
    name: "LhangJor Comsci [ติดต่อ & สอบถาม]",
    text: "โปรดสแกน QR Code หรือแตะปุ่มด้านล่างเพื่อเข้าร่วมโอเพ่นแชทสำหรับติดตามประกาศสำคัญ แจ้งข่าวสารการคัดเลือก และติดต่อสอบถามพี่ๆ ทีมงานค่ายได้โดยตรง",
    url: "https://line.me/ti/g2/XyZuIuyhi7MZCTRBDKj2rPltdvf3zw2O3MjZnQ?utm_source=invitation&utm_medium=QR_code&utm_campaign=default",
    qr: "/images/openchat-qr.svg",
  },

  organizer: ["ชุมนุมนิสิตภาควิชาวิทยาการคอมพิวเตอร์", "มหาวิทยาลัยเกษตรศาสตร์"],

  // TODO: เปลี่ยนเป็นโลโก้ผู้สนับสนุนจริง
  sponsors: Array.from({ length: 5 }, () => ({ name: "ผู้สนับสนุน (รอโลโก้)", image: "/images/sponsor-placeholder.png" })),
};

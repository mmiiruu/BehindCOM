/*
 * คำถามในฟอร์มสมัคร เพิ่ม ลบ หรือสลับได้ที่ไฟล์นี้ หน้าเว็บจะวาดช่องให้เอง
 * ทั้งหมดเป็นชุดสมมติ รอฝ่ายลงทะเบียนส่งคำถามจริง
 */

export type Field = {
  id: string;
  label: string;
  type: "text" | "tel" | "textarea" | "select" | "choice" | "birthdate" | "photo";
  /** ข้อความเมื่อไม่ได้กรอก */
  missing: string;
  optional?: boolean;
  hint?: string;
  autoComplete?: string;
  options?: string[];
  half?: boolean;
  maxLength?: number;
  /** แสดงเมื่อช่องอื่นมีค่าตามที่กำหนด */
  showIf?: { id: string; is: string };
  /** ข้อมูลสุขภาพ ต้องขอความยินยอมแยก */
  sensitive?: boolean;
};

export type Step = { title: string; intro: string; fields: Field[] };

export const steps: Step[] = [
  {
    title: "ข้อมูลของน้อง",
    intro: "ใช้ชื่อจริงตามบัตรประชาชน เพราะจะนำไปทำเอกสารค่าย",
    fields: [
      { id: "firstName", label: "ชื่อจริง", type: "text", half: true, autoComplete: "given-name", maxLength: 60, missing: "กรอกชื่อจริง" },
      { id: "lastName", label: "นามสกุล", type: "text", half: true, autoComplete: "family-name", maxLength: 60, missing: "กรอกนามสกุล" },
      { id: "nickname", label: "ชื่อเล่น", type: "text", half: true, autoComplete: "nickname", maxLength: 30, missing: "กรอกชื่อเล่น" },
      { id: "phone", label: "เบอร์โทร", type: "tel", half: true, autoComplete: "tel-national", hint: "ตัวเลข 10 หลัก", missing: "กรอกเบอร์โทร" },
      { id: "birthdate", label: "วันเกิด", type: "birthdate", missing: "เลือกวัน เดือน และปีเกิดให้ครบ" },
    ],
  },
  {
    title: "โรงเรียนและผู้ปกครอง",
    intro: "เราจะติดต่อผู้ปกครองเฉพาะเรื่องค่ายหรือเหตุฉุกเฉิน",
    fields: [
      { id: "school", label: "โรงเรียน", type: "text", autoComplete: "organization", maxLength: 100, missing: "กรอกชื่อโรงเรียน" },
      { id: "grade", label: "ชั้นเรียน", type: "choice", options: ["ม.4", "ม.5", "ม.6", "เทียบเท่า"], missing: "เลือกชั้นเรียน" },
      { id: "track", label: "แผนการเรียน", type: "select", options: ["วิทย์-คณิต", "วิทย์-คอม", "ศิลป์-คำนวณ", "ศิลป์-ภาษา", "สายอาชีพ", "อื่นๆ"], missing: "เลือกแผนการเรียน" },
      { id: "guardianName", label: "ชื่อผู้ปกครอง", type: "text", half: true, maxLength: 100, missing: "กรอกชื่อผู้ปกครอง" },
      { id: "guardianPhone", label: "เบอร์โทรผู้ปกครอง", type: "tel", half: true, hint: "ตัวเลข 10 หลัก", missing: "กรอกเบอร์โทรผู้ปกครอง" },
    ],
  },
  {
    title: "สุขภาพและการดูแล",
    intro: "ให้พี่ๆ เตรียมอาหารและยาได้ถูกต้อง ไม่มีผลต่อการคัดเลือก",
    fields: [
      { id: "allergy", label: "แพ้อาหารหรือยาไหม", type: "choice", options: ["ไม่แพ้", "แพ้"], missing: "เลือกว่าแพ้หรือไม่แพ้", sensitive: true },
      { id: "allergyDetail", label: "แพ้อะไร และอาการเป็นอย่างไร", type: "text", maxLength: 200, showIf: { id: "allergy", is: "แพ้" }, missing: "บอกสิ่งที่แพ้ เพื่อให้พี่ๆ หลีกเลี่ยงได้", sensitive: true },
      { id: "condition", label: "โรคประจำตัวหรือเรื่องที่อยากให้พี่รู้", type: "text", optional: true, maxLength: 200, missing: "", sensitive: true },
      { id: "diet", label: "อาหาร", type: "choice", options: ["ทานได้ทุกอย่าง", "ฮาลาล", "มังสวิรัติ", "เจ"], missing: "เลือกประเภทอาหาร", sensitive: true },
      { id: "shirt", label: "ไซซ์เสื้อ", type: "choice", options: ["S", "M", "L", "XL", "2XL"], missing: "เลือกไซซ์เสื้อ" },
    ],
  },
  {
    title: "ความฝันของน้อง",
    intro: "ไม่มีคำตอบถูกผิด เขียนอย่างที่คิดได้เลย",
    fields: [
      { id: "dream", label: "ถ้าเขียนโปรแกรมอะไรก็ได้ น้องอยากสร้างอะไร", type: "textarea", maxLength: 500, missing: "เล่าให้ฟังสักหน่อยว่าอยากสร้างอะไร" },
      { id: "why", label: "ทำไมถึงอยากมาค่ายนี้", type: "textarea", maxLength: 500, missing: "บอกเหตุผลที่อยากมาค่าย" },
      { id: "photo", label: "รูปถ่ายหน้าตรง", type: "photo", hint: "ไฟล์ JPG, PNG หรือ WebP ไม่เกิน 15 MB", missing: "เลือกรูปถ่าย 1 รูป" },
    ],
  },
];

export const REVIEW_TITLE = "ตรวจทานและส่ง";

export type ConsentId = "privacy" | "health" | "guardian" | "media";

export const consents: { id: ConsentId; text: string; optional?: boolean; /** หัวคอลัมน์ในชีต */ short: string }[] = [
  { id: "privacy", short: "ยินยอม: ใช้ข้อมูล", text: "ยินยอมให้ค่ายเก็บและใช้ข้อมูลในใบสมัคร เพื่อคัดเลือกและจัดค่าย" },
  { id: "health", short: "ยินยอม: ข้อมูลสุขภาพ", text: "ยินยอมให้ค่ายเก็บข้อมูลสุขภาพและอาหาร เพื่อดูแลความปลอดภัยระหว่างค่าย" },
  { id: "guardian", short: "ผู้ปกครองอนุญาต", text: "ผู้ปกครองรับทราบและอนุญาตให้สมัครแล้ว" },
  { id: "media", short: "ยินยอม: ใช้ภาพประชาสัมพันธ์", text: "ยินยอมให้ใช้ภาพถ่ายจากค่ายในการประชาสัมพันธ์", optional: true },
];

export const privacyDetail = [
  "เก็บเฉพาะข้อมูลที่กรอกในฟอร์มนี้ เพื่อคัดเลือก ติดต่อ และดูแลน้องระหว่างค่าย",
  "ผู้ที่เห็นข้อมูลคือทีมงานที่รับผิดชอบการรับสมัครและฝ่ายพยาบาลเท่านั้น",
  "ขอดู แก้ไข ลบข้อมูล หรือถอนความยินยอมได้ตลอด ผ่านช่องทางติดต่อของค่าย",
  "ข้อความนี้เป็นฉบับร่าง รอทีมงานยืนยันผู้รับผิดชอบและระยะเวลาเก็บข้อมูล",
];

export type Values = Record<string, string>;

export const isVisible = (f: Field, v: Values) => !f.showIf || v[f.showIf.id] === f.showIf.is;

export const MONTHS = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"];

/** ข้อความสำหรับหน้าตรวจทาน */
export function display(f: Field, value = "") {
  if (f.type !== "birthdate" || !value) return value;
  const [d, m, y] = value.split("/");
  return `${d} ${MONTHS[Number(m) - 1]} ${y}`;
}

export function validate(f: Field, v: Values, photoName?: string): string {
  if (!isVisible(f, v)) return "";
  const value = (f.type === "photo" ? (photoName ?? "") : (v[f.id] ?? "")).trim();
  if (f.type === "birthdate") {
    const [d, m, y] = value.split("/").map(Number);
    if (!d || !m || !y) return f.missing;
    const real = new Date(y - 543, m - 1, d);
    return real.getMonth() === m - 1 ? "" : "เดือนนี้ไม่มีวันที่ที่เลือก ลองตรวจอีกครั้ง";
  }
  if (!value) return f.optional ? "" : f.missing;
  if (f.type === "tel" && !/^0\d{9}$/.test(value.replace(/[\s-]/g, "")))
    return "เบอร์โทรต้องมี 10 หลักและขึ้นต้นด้วย 0 เช่น 0812345678";
  return "";
}

/*
 * คำถามในฟอร์มสมัคร เพิ่ม ลบ หรือสลับได้ที่ไฟล์นี้ หน้าเว็บจะวาดช่องให้เอง
 * ทั้งหมดเป็นชุดสมมติ รอฝ่ายลงทะเบียนส่งคำถามจริง
 */

export type ChallengeLink = {
  label: string;
  href: string;
  external?: boolean;
};

export type ChallengePrompt = {
  title: string;
  description: string[];
  bullets?: string[];
  hint?: string;
  example?: string;
  image?: { src: string; alt: string };
  links?: ChallengeLink[];
};

export type Field = {
  id: string;
  label: string;
  type: "text" | "tel" | "url" | "textarea" | "select" | "choice" | "birthdate" | "photo";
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
  /** คำอธิบายโจทย์ ลิงก์ หรือรูปภาพประกอบที่แสดงก่อนช่องกรอก */
  prompt?: ChallengePrompt;
};

export type Step = { title: string; intro: string; fields: Field[] };

const PROVINCES = "กรุงเทพมหานคร กระบี่ กาญจนบุรี กาฬสินธุ์ กำแพงเพชร ขอนแก่น จันทบุรี ฉะเชิงเทรา ชลบุรี ชัยนาท ชัยภูมิ ชุมพร เชียงราย เชียงใหม่ ตรัง ตราด ตาก นครนายก นครปฐม นครพนม นครราชสีมา นครศรีธรรมราช นครสวรรค์ นนทบุรี นราธิวาส น่าน บึงกาฬ บุรีรัมย์ ปทุมธานี ประจวบคีรีขันธ์ ปราจีนบุรี ปัตตานี พระนครศรีอยุธยา พะเยา พังงา พัทลุง พิจิตร พิษณุโลก เพชรบุรี เพชรบูรณ์ แพร่ ภูเก็ต มหาสารคาม มุกดาหาร แม่ฮ่องสอน ยโสธร ยะลา ร้อยเอ็ด ระนอง ระยอง ราชบุรี ลพบุรี ลำปาง ลำพูน เลย ศรีสะเกษ สกลนคร สงขลา สตูล สมุทรปราการ สมุทรสงคราม สมุทรสาคร สระแก้ว สระบุรี สิงห์บุรี สุโขทัย สุพรรณบุรี สุราษฎร์ธานี สุรินทร์ หนองคาย หนองบัวลำภู อ่างทอง อำนาจเจริญ อุดรธานี อุตรดิตถ์ อุทัยธานี อุบลราชธานี".split(" ");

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
      { id: "province", label: "จังหวัดของโรงเรียน", type: "select", options: PROVINCES, missing: "เลือกจังหวัด" },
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
  {
    title: "คำถามวิชาการ",
    intro: "ค่อยๆ ทำทีละข้อ อธิบายวิธีคิดของน้องให้ละเอียด ไม่ต้องกังวลถ้าไม่มั่นใจ",
    fields: [
      {
        id: "academic_1_code",
        label: "รหัสข้อความลับ (ข้อ 1)",
        type: "text",
        maxLength: 200,
        missing: "กรอกรหัสข้อความลับ (ข้อ 1)",
        prompt: {
          title: "ข้อ 1: ข้อความลับในรูปภาพ (Secret Message in Image)",
          description: [
            "นักวิจัยจาก Dream Lab ได้ซ่อนข้อความลับเอาไว้ในรูปภาพ ลองตรวจสอบไฟล์รูปภาพในโฟลเดอร์ Google Drive ด้านล่าง เพื่อค้นหารหัสลับที่ซ่อนอยู่",
          ],
          links: [
            {
              label: "เปิดโฟลเดอร์รูปภาพ (Google Drive)",
              href: "https://drive.google.com/drive/folders/1q5IHAPIRRVGW4e_RVseKI2AHJa0pW2e3?usp=drive_link",
              external: true,
            },
          ],
        },
      },
      {
        id: "academic_1_explain",
        label: "อธิบายขั้นตอนการหารหัสข้อความลับ (ข้อ 1)",
        type: "textarea",
        maxLength: 2000,
        missing: "อธิบายขั้นตอนการหารหัสข้อความลับ (ข้อ 1)",
      },
      {
        id: "academic_2_code",
        label: "รหัสกู้คืนระบบ (ข้อ 2)",
        type: "text",
        maxLength: 200,
        missing: "กรอกรหัสกู้คืนระบบ (ข้อ 2)",
        prompt: {
          title: "ข้อ 2: Operation Zero Noise",
          description: [
            "วิเคราะห์ชุดข้อมูล registration_data.csv จำนวน 500 แถว เพื่อค้นหาข้อมูลที่ถูกต้องทั้งหมด 8 รายการ แล้วนำค่าจากคอลัมน์ Code ของทั้ง 8 รายการมาเรียงต่อกันตามลำดับจากบนลงล่าง เพื่อถอดรหัส Master Recovery Key",
          ],
          bullets: [
            "Record_ID: ตั้งแต่ REC-00001 ถึง REC-00500",
            "Age: อายุระหว่าง 15–22 ปี",
            "Evaluation score: คะแนนประเมินระหว่าง 1–5",
            "Budget: งบประมาณระหว่าง 500–5,000 บาท (THB)",
            "Registration Date: รูปแบบ YYYY-MM-DD (ปี ค.ศ.)",
            "Email: ต้องมี @ และลงท้ายด้วย .com",
            "Verification status: Confirmed, Pending Review หรือ Cancelled",
            "Subject: Cybersecurity, Website, AI, Game Design หรือ Data Science",
          ],
          links: [{ label: "โหลดไฟล์ registration_data.csv", href: "/challenge/registration_data.csv" }],
        },
      },
      {
        id: "academic_2_explain",
        label: "อธิบายขั้นตอนการคัดกรองข้อมูล (ข้อ 2)",
        type: "textarea",
        maxLength: 2000,
        missing: "อธิบายขั้นตอนการคัดกรองข้อมูล (ข้อ 2)",
      },
      {
        id: "academic_3_answer",
        label: "คำตอบหัวข้อเทคโนโลยี (ข้อ 3)",
        type: "textarea",
        maxLength: 2500,
        missing: "เขียนอธิบายหัวข้อเทคโนโลยีที่น้องสนใจ (ข้อ 3)",
        prompt: {
          title: "ข้อ 3: สำรวจเทคโนโลยี (Explore Technology)",
          description: [
            "เลือกหัวข้อที่สนใจ 1 หัวข้อ แล้วอธิบายเทคโนโลยี แนวคิด หรือหัวข้อวิจัยที่น่าสนใจในด้านนั้น",
          ],
          bullets: [
            "Web Development",
            "AI",
            "Game Development",
            "IoT",
            "Network & Cybersecurity",
          ],
        },
      },
      {
        id: "academic_4_code",
        label: "รหัสที่ค้นพบ (ข้อ 4)",
        type: "text",
        maxLength: 200,
        missing: "กรอกรหัสที่ค้นพบ (ข้อ 4)",
        prompt: {
          title: "ข้อ 4: เว็บพี่มีไรแปลกๆ",
          description: [
            "เข้าไปที่เว็บไซต์โจทย์ด้านล่าง เพื่อค้นหาข้อมูลที่ผิดปกติและถอดรหัสที่ซ่อนอยู่",
          ],
          hint: "คำใบ้: สิ่งที่เห็นอาจไม่ใช่ทั้งหมด",
          links: [
            {
              label: "เปิดโจทย์เว็บพี่มีไรแปลกๆ (แท็บใหม่)",
              href: "https://lhangjor-challenges.vercel.app",
              external: true,
            },
          ],
        },
      },
      {
        id: "academic_4_explain",
        label: "อธิบายวิธีค้นหารหัส (ข้อ 4)",
        type: "textarea",
        maxLength: 2000,
        missing: "อธิบายวิธีค้นหารหัส (ข้อ 4)",
      },
      {
        id: "academic_5_path",
        label: "รหัสเส้นทางและจำนวนก้าว (ข้อ 5)",
        type: "text",
        maxLength: 200,
        hint: "ตัวอย่างรูปแบบ: 11-RRD...",
        missing: "กรอกรหัสเส้นทางและจำนวนก้าว (ข้อ 5)",
        prompt: {
          title: "ข้อ 5: วิ่งให้ไกล ไปให้เร็ว",
          description: [
            "เข้าไปที่เว็บไซต์โจทย์ด้านล่าง แล้วค้นหาเส้นทางที่ใช้จำนวนก้าวน้อยที่สุด ยิ่งจำนวนก้าวน้อย ยิ่งได้คะแนนสูง",
          ],
          example: "11-RRD...",
          links: [
            {
              label: "เปิดโจทย์วิ่งให้ไกล ไปให้เร็ว (แท็บใหม่)",
              href: "https://lhangjor-challenges.vercel.app/challenge-3.html",
              external: true,
            },
          ],
        },
      },
      {
        id: "academic_5_explain",
        label: "อธิบายวิธีหาเส้นทาง (ข้อ 5)",
        type: "textarea",
        maxLength: 2000,
        missing: "อธิบายวิธีหาเส้นทาง (ข้อ 5)",
      },
    ],
  },
  {
    title: "คำถามทัศนคติ",
    intro: "ตอบตามความคิดและตัวตนของน้องได้เลย ทั้ง 5 ข้อจำเป็นต้องตอบให้ครบ",
    fields: [
      {
        id: "attitude_1",
        label: "คำตอบทัศนคติ ข้อ 1",
        type: "textarea",
        maxLength: 1500,
        missing: "ตอบคำถามทัศนคติ ข้อ 1",
        prompt: {
          title: "ข้อ 1: ถ้าเลือกเป็นอุปกรณ์คอมพิวเตอร์หรือชิ้นส่วนเทคโนโลยีได้ 1 อย่าง น้องอยากเป็นอะไร และเพราะอะไร",
          description: [],
        },
      },
      {
        id: "attitude_2",
        label: "คำตอบทัศนคติ ข้อ 2",
        type: "textarea",
        maxLength: 1500,
        missing: "ตอบคำถามทัศนคติ ข้อ 2",
        prompt: {
          title: "ข้อ 2: ถ้าน้องตั้งกฎเหล็กสำหรับค่ายนี้ได้ 1 ข้อ น้องจะตั้งกฎว่าอะไร",
          description: [],
        },
      },
      {
        id: "attitude_3",
        label: "คำตอบทัศนคติ ข้อ 3",
        type: "textarea",
        maxLength: 1500,
        missing: "ตอบคำถามทัศนคติ ข้อ 3",
        prompt: {
          title: "ข้อ 3: ถ้าน้องต้องประเมินคำตอบที่ดูออกชัดเจนว่าใช้ AI เขียน น้องจะมีวิธีประเมินอย่างไร",
          description: [],
        },
      },
      {
        id: "attitude_4",
        label: "คำตอบทัศนคติ ข้อ 4",
        type: "textarea",
        maxLength: 1500,
        missing: "ตอบคำถามทัศนคติ ข้อ 4",
        prompt: {
          title: "ข้อ 4: เมื่อเจอ Error ซ้ำๆ ทั้งที่ใกล้ถึงกำหนดส่ง (Deadline) น้องจะจัดการความรู้สึกของตัวเองและแก้ปัญหาอย่างไร",
          description: [],
        },
      },
      {
        id: "attitude_5",
        label: "คำตอบทัศนคติ ข้อ 5",
        type: "textarea",
        maxLength: 1500,
        missing: "ตอบคำถามทัศนคติ ข้อ 5",
        prompt: {
          title: "ข้อ 5: เรื่องตลกที่สุดในชีวิตที่น้องสะดวกใจจะเล่าให้พี่ๆ ฟังคือเรื่องอะไร",
          description: [],
        },
      },
    ],
  },
  {
    title: "คลิปวิดีโอแนะนำตัว",
    intro: "อัดคลิปแนะนำตัวและตอบคำถามทั้ง 3 ข้อ แล้วแนบลิงก์ YouTube ด้านล่าง",
    fields: [
      {
        id: "video_url",
        label: "ลิงก์คลิปแนะนำตัวและตอบคำถามทัศนคติ",
        type: "url",
        maxLength: 300,
        hint: "วางลิงก์ YouTube เช่น https://youtu.be/... หรือ https://www.youtube.com/watch?v=...",
        missing: "กรอกลิงก์คลิปวิดีโอ YouTube",
        prompt: {
          title: "คำชี้แจงการอัดคลิปวิดีโอ",
          description: [
            "แนะนำตัวและตอบคำถามทั้ง 3 ข้อด้านล่างในคลิปเดียว",
          ],
          bullets: [
            "ความยาวไม่เกิน 2 นาที",
            "อัปโหลดบน YouTube แบบสาธารณะ (Public) หรือ ไม่เป็นสาธารณะ (Unlisted — ทุกคนที่มีลิงก์ดูได้)",
            "ความละเอียดขั้นต่ำ 720p",
            "ตรวจสอบให้เห็นใบหน้าและได้ยินเสียงชัดเจน",
            "คำถามข้อ 1: อยากลองทำอะไรในค่ายนี้? เลือกจาก Web Development, AI, Game Development, IoT หรือ Cybersecurity เพราะอะไร และถ้ามีเวลา 1 ชั่วโมงจะทำอะไร",
            "คำถามข้อ 2: จุดเริ่มต้นความสนใจด้านเทคโนโลยีหรือวิทยาการคอมพิวเตอร์ของน้องคืออะไร และคาดหวังว่าจะได้อะไรจากค่าย COMSCI KU CAMP",
            "คำถามข้อ 3: มีอะไรที่น้องอยากลองทำมานาน แต่ยังลังเลไม่กล้าทำเพราะกลัวความล้มเหลวบ้างไหม",
          ],
        },
      },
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
  if (f.type === "url") {
    try {
      const parsed = new URL(value);
      const host = parsed.hostname.toLowerCase();
      const isYoutube = host === "youtu.be" || host.endsWith("youtube.com");
      if (!["http:", "https:"].includes(parsed.protocol) || !isYoutube) {
        return "กรุณาใส่ลิงก์ YouTube ที่ถูกต้อง (เช่น https://youtu.be/... หรือ https://www.youtube.com/watch?v=...)";
      }
    } catch {
      return "รูปแบบลิงก์ไม่ถูกต้อง กรุณาใส่ลิงก์ YouTube ที่ขึ้นต้นด้วย https://";
    }
  }
  return "";
}

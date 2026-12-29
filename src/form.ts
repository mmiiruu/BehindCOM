/*
 * คำถามในฟอร์มสมัคร เพิ่ม ลบ หรือสลับได้ที่ไฟล์นี้ หน้าเว็บจะวาดช่องให้เอง
 * หนึ่ง Step คือหนึ่งหน้า: blocks (โจทย์ รูป ลิงก์) อยู่บน fields (ช่องตอบ) อยู่ล่าง
 * repo นี้เป็นสาธารณะ ห้ามใส่เฉลยหรือรหัสของโจทย์ไว้ในไฟล์นี้
 */

export type Field = {
  id: string;
  label: string;
  type: "text" | "tel" | "youtube" | "textarea" | "select" | "choice" | "birthdate" | "photo" | "file";
  /** ข้อความเมื่อไม่ได้กรอก */
  missing: string;
  /** หัวคอลัมน์ในชีต ห้ามซ้ำกัน ถ้าไม่ใส่จะใช้ label */
  column?: string;
  optional?: boolean;
  /** หัวข้อย่อย แสดงก่อนช่องนี้ */
  heading?: string;
  /** คำแนะนำเหนือช่องตอบ */
  help?: string;
  /** คำแนะนำใต้ช่องตอบ */
  hint?: string;
  autoComplete?: string;
  options?: string[];
  half?: boolean;
  maxLength?: number;
  /** แสดงเมื่อช่องอื่นมีค่าตามที่กำหนด */
  showIf?: { id: string; is: string };
  /** ข้อมูลสุขภาพ ลงแท็บแยกในชีต ถ้าเพิ่มช่องแบบนี้ต้องเพิ่มข้อยินยอมแยกใน consents ด้วย */
  sensitive?: boolean;
};

export type Block =
  | { kind: "text" | "story" | "question" | "hint"; text: string }
  | { kind: "image"; src: string; alt: string; width: number; height: number }
  /** href ว่าง = ยังไม่มีไฟล์ หน้าเว็บจะบอกน้องว่ายังไม่พร้อม */
  | { kind: "link"; label: string; href: string }
  | { kind: "list"; title?: string; items: string[]; ordered?: boolean }
  | { kind: "criteria"; title: string; rows: [string, string][] };

export type Step = {
  title: string;
  /** ชื่อในเมนู ถ้าไม่ใส่จะใช้ title */
  nav?: string;
  /** ป้ายภาษาอังกฤษมุมขวาของหัวข้อ */
  en?: string;
  intro: string;
  /** ข้อมูลส่วนตัว ไม่เก็บค้างไว้ในเครื่องหลังปิดแท็บ */
  personal?: boolean;
  blocks?: Block[];
  fields: Field[];
};

const PROVINCES = "กรุงเทพมหานคร กระบี่ กาญจนบุรี กาฬสินธุ์ กำแพงเพชร ขอนแก่น จันทบุรี ฉะเชิงเทรา ชลบุรี ชัยนาท ชัยภูมิ ชุมพร เชียงราย เชียงใหม่ ตรัง ตราด ตาก นครนายก นครปฐม นครพนม นครราชสีมา นครศรีธรรมราช นครสวรรค์ นนทบุรี นราธิวาส น่าน บึงกาฬ บุรีรัมย์ ปทุมธานี ประจวบคีรีขันธ์ ปราจีนบุรี ปัตตานี พระนครศรีอยุธยา พะเยา พังงา พัทลุง พิจิตร พิษณุโลก เพชรบุรี เพชรบูรณ์ แพร่ ภูเก็ต มหาสารคาม มุกดาหาร แม่ฮ่องสอน ยโสธร ยะลา ร้อยเอ็ด ระนอง ระยอง ราชบุรี ลพบุรี ลำปาง ลำพูน เลย ศรีสะเกษ สกลนคร สงขลา สตูล สมุทรปราการ สมุทรสงคราม สมุทรสาคร สระแก้ว สระบุรี สิงห์บุรี สุโขทัย สุพรรณบุรี สุราษฎร์ธานี สุรินทร์ หนองคาย หนองบัวลำภู อ่างทอง อำนาจเจริญ อุดรธานี อุตรดิตถ์ อุทัยธานี อุบลราชธานี".split(" ");

const CODE_MAX = 300;
const LONG_MAX = 3000;

export const steps: Step[] = [
  {
    title: "ข้อมูลส่วนตัว",
    en: "ABOUT YOU",
    intro: "ใช้ชื่อจริงตามบัตรประชาชน ข้ามไปดูโจทย์ก่อนแล้วค่อยกลับมากรอกก็ได้",
    personal: true,
    fields: [
      { id: "firstName", heading: "ตัวน้อง", label: "ชื่อจริง", type: "text", half: true, autoComplete: "given-name", maxLength: 60, missing: "กรอกชื่อจริง" },
      { id: "lastName", label: "นามสกุล", type: "text", half: true, autoComplete: "family-name", maxLength: 60, missing: "กรอกนามสกุล" },
      { id: "nickname", label: "ชื่อเล่น", type: "text", half: true, autoComplete: "nickname", maxLength: 30, missing: "กรอกชื่อเล่น" },
      { id: "phone", label: "เบอร์โทร", type: "tel", half: true, autoComplete: "tel-national", hint: "ตัวเลข 10 หลัก", missing: "กรอกเบอร์โทร" },
      { id: "birthdate", label: "วันเกิด", type: "birthdate", missing: "เลือกวัน เดือน และปีเกิดให้ครบ" },
      { id: "line", label: "LINE ID", type: "text", optional: true, maxLength: 60, hint: "ใช้ติดต่อเมื่อโทรไม่ติด", missing: "" },
      { id: "school", heading: "การเรียน", label: "โรงเรียน", type: "text", half: true, autoComplete: "organization", maxLength: 100, missing: "กรอกชื่อโรงเรียน" },
      { id: "province", label: "จังหวัดของโรงเรียน", type: "select", half: true, options: PROVINCES, missing: "เลือกจังหวัด" },
      { id: "grade", label: "ชั้นเรียน", type: "choice", options: ["ม.3", "ม.4", "ม.5", "เทียบเท่า"], missing: "เลือกชั้นเรียน" },
      { id: "track", label: "แผนการเรียน", type: "select", options: ["วิทย์-คณิต", "วิทย์-คอม", "ศิลป์-คำนวณ", "ศิลป์-ภาษา", "สายอาชีพ", "อื่นๆ"], missing: "เลือกแผนการเรียน" },
      { id: "coding", label: "เคยเขียนโปรแกรมไหม", type: "choice", options: ["ไม่เคย", "เคยลองนิดหน่อย", "เขียนเป็นประจำ"], missing: "เลือกข้อที่ตรงกับน้อง" },
      { id: "guardianName", heading: "ผู้ปกครอง", label: "ชื่อและนามสกุลผู้ปกครอง", column: "ชื่อผู้ปกครอง", type: "text", maxLength: 100, missing: "กรอกชื่อผู้ปกครอง" },
      { id: "guardianRelation", label: "เกี่ยวข้องเป็น", column: "ความเกี่ยวข้องของผู้ปกครอง", type: "select", half: true, options: ["แม่", "พ่อ", "ปู่ ย่า ตา ยาย", "ลุง ป้า น้า อา", "พี่", "อื่นๆ"], missing: "เลือกความเกี่ยวข้อง" },
      { id: "guardianPhone", label: "เบอร์โทรผู้ปกครอง", type: "tel", half: true, hint: "โทรเฉพาะเรื่องค่ายหรือเหตุฉุกเฉิน", missing: "กรอกเบอร์โทรผู้ปกครอง" },
      { id: "pp7", heading: "เอกสาร", label: "ปพ.7", column: "ไฟล์ ปพ.7", type: "file", optional: true, hint: "ขนาดไฟล์ไม่เกิน 10 MB", missing: "แนบไฟล์ ปพ.7" },
    ],
  },
  {
    title: "ข้อความลับใน Dream Lab",
    en: "CHALLENGE 1",
    nav: "โจทย์ 1 ข้อความลับใน Dream Lab",
    intro: "โจทย์วิชาการ ข้อ 1 จาก 5 บังคับทำ",
    blocks: [
      { kind: "story", text: "ในระบบบันทึกข้อมูลเก่าของ Dream Lab มีรายงานว่านักวิจัยเคยซ่อนรหัสข้อความลับบางอย่างไว้ในไฟล์รูปภาพ เพื่อเชื่อมต่อไปยังเส้นทางข้อมูลที่ถูกปิดผนึกไว้ แต่ดูเหมือนข้อมูลนั้นจะถูกเข้ารหัสเป็นชุดตัวเลข และมีด่านการแปลงข้อมูลคอยคัดกรองผู้ที่ตั้งใจตามหาจริงๆ" },
      // ไฟล์ใน public ต้องเป็นต้นฉบับ ห้ามย่อหรือบีบอัด ข้อมูลที่ซ่อนอยู่จะหาย
      { kind: "image", src: "/challenge/cam-04-dream-lab.jpeg", alt: "ภาพกล้องวงจรปิด CAM 04 ในห้องเซิร์ฟเวอร์ของ Dream Lab มีคนสวมฮู้ดและหน้ากากหลายคนอยู่ระหว่างตู้เซิร์ฟเวอร์", width: 1152, height: 864 },
      { kind: "hint", text: "\"ข้อมูลไม่ได้ซ่อนอยู่แค่ในภาพ แต่ถูกต่อหางไว้ท้ายไฟล์\"\nน้องๆ ลองค้นหารูปภาพที่พวกพี่ให้ ให้ลึกลงไปแล้วน้องๆ จะเจอคำตอบได้จากภาพนี้" },
      { kind: "link", label: "โหลดรูปจาก Google Drive", href: "https://drive.google.com/file/d/1Pq80OobpRW2IkyYgIyy5KvfU3p3hYQgf/view" },
      { kind: "question", text: "พี่ๆ ต้องการให้น้องๆ ลองกู้คืนรหัสข้อความลับนี้ขึ้นมาให้ได้และเพื่อพิสูจน์ว่าน้องพร้อมจะลงมือไขปริศนาไปด้วยกันและพร้อมที่จะเรียนรู้อะไรใหม่ๆ ไปกับภารกิจในครั้งนี้" },
    ],
    fields: [
      { id: "q1Code", label: "รหัสข้อความลับ", column: "โจทย์ 1 รหัส", help: "น้องๆ ต้องตอบรหัสข้อความลับในช่องนี้", type: "text", maxLength: CODE_MAX, missing: "กรอกรหัสข้อความลับ" },
      { id: "q1How", label: "ขั้นตอนการหาคำตอบ", column: "โจทย์ 1 วิธีคิด", help: "น้องๆ ต้องอธิบายขั้นตอนการหาคำตอบในช่องนี้", type: "textarea", maxLength: LONG_MAX, missing: "อธิบายขั้นตอนการหาคำตอบ" },
    ],
  },
  {
    title: "Operation Zero Noise กอบกู้ระบบ AI ก่อนล่มสลาย",
    en: "CHALLENGE 2",
    nav: "โจทย์ 2 Operation Zero Noise",
    intro: "โจทย์วิชาการ ข้อ 2 จาก 5 บังคับทำ",
    blocks: [
      { kind: "story", text: "ในปี ค.ศ. 6767 โลกขับเคลื่อนด้วยระบบ AI กลาง ที่มีข้อมูลไหลเวียนนับแสนล้านรายการต่อวินาที แต่วันนี้เกิดเหตุขัดข้องครั้งใหญ่ ไวรัสข้อมูลขยะได้เข้าแทรกแซงฐานข้อมูลหลัก จนข้อมูลที่เคยแม่นยำถูกบิดเบือน ทั้งรูปแบบผิดเพี้ยน ค่าติดลบ และข้อมูลปลอมที่ปะปนกัน จนระบบ AI ทำงานผิดพลาดและกำลังจะปิดตัวลง" },
      { kind: "text", text: "จากการสแกนครั้งสุดท้าย พบว่าในแพ็กเกจข้อมูล 500 แถวที่ดึงออกมาได้ มีข้อมูลที่ \"บริสุทธิ์และไม่ติดไวรัส\" หลงเหลืออยู่เพียง 8 แถวเท่านั้น และรหัสกู้คืนระบบ (Master Recovery Key) ถูกซ่อนอยู่ในคอลัมน์ Code ของ 8 แถวนี้" },
      { kind: "list", title: "หน้าที่ของน้องๆ ในฐานะทีมกอบกู้ระบบ", ordered: true, items: [
        "กู้และจัดระเบียบข้อมูล นำข้อมูลดิบที่ทีมส่งให้ไปวางและจัดการในนามสกุลไฟล์ csv ที่กำหนด",
        "คัดกรองข้อมูลที่ติดไวรัส ตรวจสอบข้อมูลทุกแถวเทียบกับ \"เกณฑ์มาตรฐานข้อมูลที่ปลอดภัย\"",
        "ปลดล็อกรหัสกู้คืน คัดแยกเฉพาะ 8 แถวที่ถูกต้อง 100% ออกมา แล้วนำตัวอักษรจากคอลัมน์ Code มาเรียงต่อกันจากบนลงล่าง เพื่อนำไปกรอกเป็นรหัสผ่านรีสตาร์ตระบบ AI ก่อนที่ทุกอย่างจะสายเกินไป!",
      ] },
      { kind: "criteria", title: "Safe Data Standards and Criteria", rows: [
        ["Record_ID", "Must follow the unique format REC-00001 to REC-00500."],
        ["Age", "Between 15 and 22 years old."],
        ["Evaluation score", "Between 1 and 5 points."],
        ["Budget (THB)", "Between 500 and 5,000 THB."],
        ["Registration Date", "Must follow the YYYY-MM-DD format using the Gregorian calendar (AD/CE)."],
        ["Email", "Must contain @ and end with .com"],
        ["Verification status", "Must be one of the following values only: Confirmed, Pending Review, or Cancelled."],
        ["Subject", "Must be one of the following only: Cybersecurity, Website, AI, Game Design, or Data Science."],
      ] },
      { kind: "link", label: "โหลดไฟล์ registration_data.csv", href: "/challenge/registration_data.csv" },
    ],
    fields: [
      { id: "q2Code", label: "รหัสผ่านรีสตาร์ตระบบ", column: "โจทย์ 2 รหัส", help: "น้องๆ ต้องกรอกรหัสผ่านที่ได้ลงในช่องนี้", type: "text", maxLength: CODE_MAX, missing: "กรอกรหัสผ่านที่ได้" },
      { id: "q2How", label: "ขั้นตอนการหารหัสผ่าน", column: "โจทย์ 2 วิธีคิด", help: "น้องๆ ต้องอธิบายขั้นตอนการหารหัสผ่านในช่องนี้", type: "textarea", maxLength: LONG_MAX, missing: "อธิบายขั้นตอนการหารหัสผ่าน" },
    ],
  },
  {
    title: "เล่าเรื่องที่น้องรู้ให้พี่ฟัง",
    en: "CHALLENGE 3",
    nav: "โจทย์ 3 เล่าเรื่องที่น้องรู้",
    intro: "โจทย์วิชาการ ข้อ 3 จาก 5 บังคับทำ",
    blocks: [
      { kind: "question", text: "เลือก 1 หัวข้อจาก Web Development, Artificial Intelligence (AI), Game Development, Internet of Things (IoT) หรือ Network & Cybersecurity แล้วเล่าเรื่องที่น้องรู้เกี่ยวกับหัวข้อนั้นให้พี่ฟัง" },
      { kind: "text", text: "อาจเป็นความรู้ที่น่าสนใจ เทคโนโลยีที่น้องชื่นชอบ หรือเรื่องที่น้องเคยศึกษาค้นคว้ามา ลองเล่าให้พี่เข้าใจ ให้พี่พึ่งไปเลย" },
    ],
    fields: [
      { id: "q3Topic", label: "หัวข้อที่เลือก", column: "โจทย์ 3 หัวข้อ", type: "choice", options: ["Web Development", "Artificial Intelligence (AI)", "Game Development", "Internet of Things (IoT)", "Network & Cybersecurity"], missing: "เลือก 1 หัวข้อ" },
      { id: "q3Story", label: "เล่าเรื่องที่น่าสนใจเกี่ยวกับหัวข้อที่น้องเลือกให้พี่ฟัง", column: "โจทย์ 3 คำตอบ", type: "textarea", maxLength: LONG_MAX, missing: "เล่าเรื่องที่น้องรู้เกี่ยวกับหัวข้อนี้" },
    ],
  },
  {
    title: "เว็บพี่มีไรแปลกๆ",
    en: "CHALLENGE 4",
    nav: "โจทย์ 4 เว็บพี่มีไรแปลกๆ",
    intro: "โจทย์วิชาการ ข้อ 4 จาก 5 บังคับทำ",
    blocks: [
      { kind: "text", text: "ภายในเว็บไซต์ตามลิงก์ด้านล่าง มีการจัดเก็บข้อมูลจำนวนหนึ่งไว้ แต่ข้อมูลบางส่วนมีความผิดปกติ และมีรหัสบางอย่างซ่อนอยู่ภายในเว็บไซต์" },
      { kind: "text", text: "ภารกิจของน้องคือการประยุกต์ใช้ความรู้ทางด้านคอมพิวเตอร์ในการวิเคราะห์ข้อมูล ค้นหาความผิดปกติ และตามหารหัสที่ซ่อนอยู่ เพื่อนำมาตอบคำถามพร้อมอธิบายแนวคิดและวิธีการค้นหารหัส" },
      { kind: "hint", text: "สิ่งที่มองเห็นบนหน้าเว็บไซต์ อาจไม่ใช่ทั้งหมดที่ซ่อนอยู่ภายในเว็บไซต์" },
      { kind: "link", label: "เปิดเว็บไซต์ภารกิจ", href: "https://lhangjor-challenges.vercel.app" },
    ],
    fields: [
      { id: "q4Code", label: "รหัสที่น้องค้นพบคืออะไร?", column: "โจทย์ 4 รหัส", type: "text", maxLength: CODE_MAX, missing: "กรอกรหัสที่ค้นพบ" },
      { id: "q4How", label: "อธิบายแนวคิดและขั้นตอนที่น้องใช้ในการค้นหารหัส", column: "โจทย์ 4 วิธีคิด", type: "textarea", maxLength: LONG_MAX, missing: "อธิบายแนวคิดและขั้นตอนที่ใช้" },
    ],
  },
  {
    title: "วิ่งให้ไกล ไปให้เร็ว",
    en: "CHALLENGE 5",
    nav: "โจทย์ 5 วิ่งให้ไกล ไปให้เร็ว",
    intro: "โจทย์วิชาการ ข้อ 5 จาก 5 บังคับทำ",
    blocks: [
      { kind: "text", text: "ภายในเว็บไซต์ตามลิงก์ด้านล่าง มีเกมที่ให้น้องควบคุมหุ่นยนต์เดินทางไปยังจุดหมาย โดยมีอุปสรรคและเงื่อนไขต่างๆ ที่น้องต้องปฏิบัติตาม" },
      { kind: "text", text: "ภารกิจของน้องคือการประยุกต์ใช้ความรู้ทางด้านคอมพิวเตอร์และทักษะการแก้ปัญหาในการวิเคราะห์ วางแผน และค้นหาเส้นทางที่ใช้จำนวนก้าวน้อยที่สุด เมื่อทำภารกิจสำเร็จ น้องจะได้รับรหัสเพื่อนำมาตอบคำถาม พร้อมอธิบายแนวคิดและวิธีการแก้ปัญหา" },
      { kind: "question", text: "ยิ่งใช้จำนวนก้าวน้อยเท่าไร คะแนนที่ได้รับก็จะยิ่งสูงขึ้น" },
      { kind: "link", label: "เปิดเกมภารกิจ", href: "https://lhangjor-challenges.vercel.app/challenge-2.html" },
    ],
    fields: [
      // รหัสมีเส้นทางเดินทั้งหมด จึงยาวกว่าข้ออื่น
      { id: "q5Code", label: "รหัสที่น้องได้รับคืออะไร?", column: "โจทย์ 5 รหัส", help: "คัดลอกรหัสที่ประกอบด้วยจำนวนก้าวและเส้นทางการเดินจากหน้าเว็บไซต์มาตอบได้เลย เช่น 11-RRD...", type: "text", maxLength: 2000, missing: "กรอกรหัสที่ได้รับ" },
      { id: "q5How", label: "อธิบายแนวคิดและขั้นตอนการหาเส้นทาง พร้อมเหตุผลที่เลือกใช้เส้นทางดังกล่าว", column: "โจทย์ 5 วิธีคิด", type: "textarea", maxLength: LONG_MAX, missing: "อธิบายแนวคิดและเหตุผลที่เลือกเส้นทางนี้" },
    ],
  },
  {
    title: "คำถามทัศนคติ",
    en: "5 ATTITUDE QUESTIONS",
    intro: "มี 5 ข้อ บังคับตอบทุกข้อ",
    fields: [
      { id: "a1", label: "1. ถ้าให้น้องๆ เลือกเป็นอุปกรณ์คอม หรือชิ้นส่วนเทคอะไรก็ได้ในโลกใบนี้ น้องๆ คิดว่าตัวเองจะเป็นของชิ้นไหน เพราะอะไร", column: "ทัศนคติ 1 เป็นอุปกรณ์ชิ้นไหน", type: "textarea", maxLength: LONG_MAX, missing: "ตอบข้อ 1" },
      { id: "a2", label: "2. ถ้าค่ายนี้มีกฎเหล็ก 1 ข้อที่คุณตั้งเองได้ คุณจะตั้งกฎว่าอะไร?", column: "ทัศนคติ 2 กฎเหล็ก", type: "textarea", maxLength: LONG_MAX, missing: "ตอบข้อ 2" },
      { id: "a3", label: "3. สมมุติว่าเราต้องถามคำถามเพื่อคัดเลือกคน แต่คนตอบเจน AI มาตอบอย่างเห็นได้ชัด น้องจะประเมินคำตอบจากอะไร", column: "ทัศนคติ 3 คำตอบจาก AI", type: "textarea", maxLength: LONG_MAX, missing: "ตอบข้อ 3" },
      { id: "a4", label: "4. ในสายคอมพิวเตอร์ การเขียนโค้ดแล้วเจอ Error เป็นเรื่องปกติที่เกิดขึ้นได้ตลอดเวลา ถ้าน้องกำลังทำโปรเจกต์หรือภารกิจหนึ่งในค่ายแล้วระบบพังซ้ำๆ จนเวลาใกล้หมด น้องจะมีวิธีจัดการกับความรู้สึกตัวเองและแก้ปัญหาตรงหน้านั้นอย่างไร", column: "ทัศนคติ 4 ระบบพังใกล้หมดเวลา", type: "textarea", maxLength: LONG_MAX, missing: "ตอบข้อ 4" },
      { id: "a5", label: "5. เรื่องที่ตลกสุดในชีวิตที่กล้าเล่าให้คนในค่ายฟังคือเรื่องอะไร?", column: "ทัศนคติ 5 เรื่องตลก", type: "textarea", maxLength: LONG_MAX, missing: "ตอบข้อ 5" },
    ],
  },
  {
    title: "คลิปทัศนคติ",
    en: "INTRO VIDEO",
    intro: "อัดคลิปเดียว แนะนำตัวและตอบคำถาม 3 ข้อ บังคับส่ง",
    blocks: [
      { kind: "list", title: "🎬 กติกาการส่งคลิปทัศนคติ", items: [
        "อัดคลิปวิดีโอแนะนำตัวและตอบคำถามทัศนคติทั้งหมด 3 ข้อ ความยาวไม่เกิน 2 นาที",
        "อัปโหลดขึ้น YouTube แล้วนำลิงก์มาส่งในช่องด้านล่าง",
        "ตั้งเป็น \"สาธารณะ\" (Public) ก็ได้ ถ้าไม่อยากลงแบบสาธารณะ ให้เลือก \"ไม่เป็นสาธารณะ\" (Unlisted) ทุกคนที่มีลิงก์จะดูวิดีโอได้",
        "อย่าเลือก \"ส่วนตัว\" (Private) เพราะพี่ๆ จะเปิดดูไม่ได้",
        "แนะนำความละเอียด 720p ขึ้นไป เห็นใบหน้าชัดเจน และเสียงพูดฟังชัด ไม่มีเสียงรบกวน",
      ] },
      { kind: "list", title: "คำถามที่ต้องตอบในคลิป", ordered: true, items: [
        "น้องอยากลองทำอะไรในค่ายนี้? เลือกหนึ่งหัวข้อจาก Web, AI, Game Development, IoT หรือ Cybersecurity แล้วเล่าว่าอะไรทำให้น้องสนใจ ถ้ามีเวลาให้ลองเล่น 1 ชั่วโมง น้องอยากทำอะไรเกี่ยวกับหัวข้อที่น้องเลือก",
        "สำหรับน้อง อะไรคือจุดเริ่มต้นที่ทำให้เริ่มสนใจโลกของเทคโนโลยีหรือวิทยาการคอมพิวเตอร์ และถ้าน้องมีโอกาสได้เข้ามาใน COMSCI KU CAMP ในครั้งนี้ น้องๆ คิดว่าจะได้อะไรกลับไปบ้างจากค่ายในครั้งนี้",
        "เคยมีเรื่องไหนในชีวิตที่น้องอยากลองทำมากๆ แต่เคยลังเลหรือไม่กล้าเริ่มเพราะกลัวทำไม่ได้ไหมครับ จะเป็นเกี่ยวกับการเรียนหรือเรื่องอะไรก็ได้หมดเลยนะครับ ขอแค่น้องๆ กล้าตอบ",
      ] },
    ],
    fields: [
      { id: "clip", label: "ลิงก์คลิป YouTube", column: "ลิงก์คลิป", type: "youtube", maxLength: 300, hint: "เช่น https://youtu.be/xxxxxxxxxxx", missing: "วางลิงก์คลิป YouTube" },
    ],
  },
];

export const CONSENT_TITLE = "ความยินยอม PDPA";

export type ConsentId = "privacy" | "guardian";

export const consents: { id: ConsentId; text: string; optional?: boolean; /** หัวคอลัมน์ในชีต */ short: string }[] = [
  { id: "privacy", short: "ยินยอม: ใช้ข้อมูล", text: "ข้าพเจ้าได้อ่านและเข้าใจรายละเอียดการเก็บรวบรวม ใช้ และเปิดเผยข้อมูลส่วนบุคคล และยินยอมให้ดำเนินการตามเงื่อนไขที่ระบุไว้ในหนังสือแจ้งข้อมูลด้านล่าง" },
  { id: "guardian", short: "ผู้ปกครองอนุญาต", text: "ผู้ปกครองรับทราบและอนุญาตให้สมัครแล้ว" },
];

export const pdpa = {
  title: "หนังสือแจ้งข้อมูลและขอความยินยอมเบื้องต้น (PDPA) — LhangJor Comsci",
  paragraphs: [
    "ทางผู้จัดทำขอแจ้งให้ทราบว่า ข้อมูลที่กรอกในแบบฟอร์มนี้ รวมถึงคำตอบและคลิปวิดีโอแนะนำตัว (YouTube แบบเป็นสาธารณะ หรือไม่เป็นสาธารณะ) จะถูกเก็บรวบรวมและใช้เพื่อการพิจารณาคัดเลือกผู้เข้าร่วมค่ายและการติดต่อประสานงานด้านการรับสมัครเท่านั้น โดยจำกัดการเข้าถึงเฉพาะคณะกรรมการและทีมงานที่เกี่ยวข้อง",
    "สำหรับผู้ที่ผ่านการคัดเลือกและเข้าร่วมกิจกรรม จะมีการบันทึกภาพนิ่งและวิดีโอระหว่างค่ายเพื่อใช้ในการบันทึกกิจกรรม รายงานผล การประชาสัมพันธ์ของค่ายและภาควิชา รวมถึงการจัดทำสื่อสรุปผลและสื่อประชาสัมพันธ์เพื่อส่งมอบหรือเผยแพร่ให้แก่ผู้สนับสนุน (สปอนเซอร์) ของค่าย ทั้งนี้ สื่อประชาสัมพันธ์และเอกสารรายงานผลที่ได้จัดทำหรือเผยแพร่ไปแล้วอาจไม่สามารถดำเนินการลบ แก้ไข หรือเรียกคืนได้ในภายหลัง ผู้ผ่านการคัดเลือกจะต้องลงนามรับทราบและให้ความยินยอมตามเอกสาร PDPA ฉบับสมบูรณ์ (รวมถึงการดำเนินการเอกสารที่เกี่ยวข้องกับผู้ปกครองตามความเหมาะสม) ในช่วงประกาศผลและยืนยันสิทธิ์",
    "ข้อมูลของคลิปวิดีโอที่ใช้ในการคัดเลือกจะถูกดำเนินการลบหรือยุติการอ้างอิงตามระยะเวลาที่คณะผู้จัดทำกำหนดหลังเสร็จสิ้นกระบวนการรับสมัคร น้อง ๆ สามารถติดต่อคณะผู้จัดทำเพื่อสอบถาม แก้ไขข้อมูล หรือขอถอนความยินยอมได้ตามช่องทางติดต่อของค่าย",
  ],
};

export type Values = Record<string, string>;

export const isVisible = (f: Field, v: Values) => !f.showIf || v[f.showIf.id] === f.showIf.is;

export const MONTHS = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"];

/** ข้อความสำหรับหน้าตรวจทาน */
export function display(f: Field, value = "") {
  if (f.type !== "birthdate" || !value) return value;
  const [d, m, y] = value.split("/");
  return `${d} ${MONTHS[Number(m) - 1]} ${y}`;
}

const YOUTUBE = /^(https?:\/\/)?((www\.|m\.)?youtube\.com\/(watch\?(\S*&)?v=|shorts\/|live\/)|youtu\.be\/)[\w-]{11}(?![\w-])\S*$/;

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
  if (f.type === "youtube" && !YOUTUBE.test(value))
    return "ลิงก์นี้ไม่ใช่ลิงก์คลิป YouTube กดแชร์ที่คลิปแล้วคัดลอกลิงก์มาวาง";
  return "";
}

/** ช่องในหน้านี้ที่ยังส่งไม่ได้ พร้อมข้อความบอกว่าต้องแก้อะไร */
export function problems(s: Step, v: Values, photoName?: string) {
  const out: Record<string, string> = {};
  for (const f of s.fields) {
    const message = validate(f, v, photoName);
    if (message) out[f.id] = message;
  }
  return out;
}

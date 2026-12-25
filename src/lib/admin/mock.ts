import type {
  AdminApiService,
  AdminSession,
  AdminUser,
  ApplicantQuery,
  ApplicantRecord,
  ApplicationStatus,
  AuditEntry,
  CampSettings,
  DashboardStats,
  ReviewPatch,
  UserRole,
} from "./types";
import { confirmationsOf, withDuplicates } from "./records";

/**
 * ข้อมูลจำลอง (Mock Data) สำหรับพัฒนาและทดสอบหน้า Admin UI
 * ใช้เฉพาะเมื่อ Backend Admin APIs ยังไม่พร้อมใช้งาน
 * ห้ามใช้ข้อมูลนี้แทนข้อมูลจริงใน Production
 */
const MOCK_USERS_INITIAL: AdminUser[] = [
  {
    id: "usr-01",
    name: "ธนวัฒน์ ใจดี (Admin)",
    email: "thanawat.admin@ku.th",
    role: "admin",
    lastLoginAt: "2026-12-24 11:20:00",
    createdAt: "2026-12-01 09:00:00",
  },
  {
    id: "usr-02",
    name: "ปภาวรินท์ คัดเลือก",
    email: "papawarin.sel@ku.th",
    role: "selector",
    lastLoginAt: "2026-12-24 10:05:12",
    createdAt: "2026-12-03 14:10:00",
  },
  {
    id: "usr-03",
    name: "กฤติน อ่านใบสมัคร",
    email: "krittin.read@ku.th",
    role: "reader",
    lastLoginAt: "2026-12-23 19:42:30",
    createdAt: "2026-12-05 16:30:00",
  },
  {
    id: "usr-04",
    name: "ณัฐธิดา สมมติ",
    email: "nattida.app@gmail.com",
    role: "applicant",
    lastLoginAt: "2026-12-24 08:15:44",
    createdAt: "2026-12-20 12:00:00",
  },
];

const MOCK_APPLICANTS_INITIAL: ApplicantRecord[] = [
  {
    id: "LJ0001",
    email: "pichaya.dev@gmail.com",
    googleName: "Pichaya S.",
    submittedAt: "2026-12-20 14:22:10",
    updatedAt: "2026-12-21 09:15:00",
    status: "accepted",
    score: 92,
    reviewerNotes: "คำอธิบายข้อ 2 และข้อ 5 ชัดเจนมาก มีกระบวนการคิดเป็นระบบ คลิปแนะนำตัวสื่อสารดี",
    photoUrl: "",
    consents: { privacy: true, health: true, guardian: true, media: true },
    values: {
      firstName: "พิชญา",
      lastName: "สุขสวัสดิ์",
      nickname: "พั้นช์",
      phone: "0812345678",
      birthdate: "14/5/2552",
      school: "โรงเรียนเตรียมอุดมศึกษา",
      grade: "ม.5",
      track: "วิทย์-คณิต",
      guardianName: "สมชาย สุขสวัสดิ์",
      guardianPhone: "0891112233",
      allergy: "ไม่แพ้",
      allergyDetail: "",
      condition: "",
      diet: "ทานได้ทุกอย่าง",
      shirt: "M",
      dream: "อยากสร้างแพลตฟอร์มช่วยนักเรียนต่างจังหวัดฝึกเขียนโค้ดแบบโต้ตอบได้แม้เน็ตช้า",
      why: "อยากเจอเพื่อนที่สนใจคอมพิวเตอร์เหมือนกัน และได้ลองทำโปรเจกต์จริงกับพี่ๆ ม.เกษตร",
      academic_1_code: "DREAM-LAB-404",
      academic_1_explain: "ดาวน์โหลดภาพจาก Google Drive แล้วตรวจสอบค่า Metadata และ LSB ของพิกเซลสีแดงจนพบข้อความที่ซ่อนอยู่",
      academic_2_code: "ZRN-8A1F-K29C",
      academic_2_explain: "เขียนสคริปต์ Python ด้วย pandas กรองทีละเงื่อนไข: Record_ID 00001-00500, Age 15-22, Score 1-5, Budget 500-5000, วันที่ YYYY-MM-DD, อีเมลลงท้าย .com, สถานะและวิชาตามที่กำหนด เหลือ 8 แถวแล้วนำคอลัมน์ Code มาต่อกัน",
      academic_3_answer: "หัวข้อ: AI — สนใจเรื่อง Retrieval-Augmented Generation (RAG) เพราะช่วยลดปัญหา LLM แต่งข้อมูลเอง โดยดึงเอกสารอ้างอิงจริงมาประกอบการตอบคำถาม ทำให้ใช้ในงานศึกษาและงานวิจัยได้แม่นยำขึ้น",
      academic_4_code: "HIDDEN-DOM-99",
      academic_4_explain: "เปิด DevTools ดู Element และ Network tab พบคอมเมนต์และข้อมูลที่ถูกซ่อนด้วย CSS พร้อมค่าใน JavaScript bundle",
      academic_5_path: "14-RRDDRRULLDDR",
      academic_5_explain: "ใช้ Breadth-First Search (BFS) หาเส้นทางที่สั้นที่สุดจากจุดเริ่มต้นถึงเป้าหมาย ได้ทั้งหมด 14 ก้าว",
      attitude_1: "อยากเป็น SSD เพราะเก็บข้อมูลได้เร็ว เชื่อมต่อระหว่างหน่วยประมวลผลกับข้อมูลอย่างเงียบๆ แต่สำคัญ",
      attitude_2: "กฎเหล็กคือ 'ถามได้เสมอ ไม่ต้องกลัวดูไม่เก่ง' เพื่อให้ทุกคนกล้าลองผิดลองถูก",
      attitude_3: "จะดูโครงสร้างประโยคที่ซ้ำซาก การยกตัวอย่างที่กว้างเกินจริง แล้วชวนคุยถามเจาะลึกถึงเหตุผลเบื้องหลังคำตอบ",
      attitude_4: "พักหายใจ 2 นาที อ่าน Error message ทีละบรรทัด แยกปัญหาเป็นส่วนเล็กๆ แล้วทดสอบทีละจุดหรือขอคำปรึกษาพี่ๆ",
      attitude_5: "เคยแก้บั๊กอยู่ 3 ชั่วโมงสุดท้ายพบว่าลืมเซฟไฟล์ก่อนรันโค้ด",
      video_url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    },
  },
  {
    id: "LJ0002",
    email: "krit.gamer@gmail.com",
    googleName: "Krit K.",
    submittedAt: "2026-12-22 18:40:05",
    updatedAt: "2026-12-22 18:40:05",
    status: "reviewing",
    score: 78,
    reviewerNotes: "สนใจ Game Dev ชัดเจน คำตอบข้อ 5 ยังไม่สั้นที่สุดแต่มีวิธีคิดดี",
    photoUrl: "",
    consents: { privacy: true, health: true, guardian: true, media: false },
    values: {
      firstName: "กฤต",
      lastName: "แก้วมณี",
      nickname: "กฤต",
      phone: "0823456789",
      birthdate: "22/9/2551",
      school: "โรงเรียนสวนกุหลาบวิทยาลัย",
      grade: "ม.6",
      track: "วิทย์-คอม",
      guardianName: "วิภา แก้วมณี",
      guardianPhone: "0862223344",
      allergy: "แพ้",
      allergyDetail: "แพ้กุ้ง มีผื่นขึ้น",
      condition: "",
      diet: "ทานได้ทุกอย่าง",
      shirt: "L",
      dream: "สร้างเกม 2D ที่สอนเรื่องอัลกอริทึมพื้นฐานผ่านการแก้ปริศนา",
      why: "อยากเรียนรู้การทำงานเป็นทีมและหาประสบการณ์ก่อนเข้ามหาวิทยาลัย",
      academic_1_code: "DREAM-LAB-404",
      academic_1_explain: "ใช้เครื่องมือตรวจสเปกตรัมและ Steganography อ่านข้อความที่ซ่อนในภาพ",
      academic_2_code: "ZRN-8A1F-K29C",
      academic_2_explain: "ใช้ Excel/Google Sheets ทำ Filter ทีละคอลัมน์ตามเงื่อนไขทั้ง 8 ข้อ",
      academic_3_answer: "หัวข้อ: Game Development — สนใจเรื่อง Procedural Content Generation ที่ช่วยสร้างด่านในเกมอัตโนมัติจาก seed ทำให้เล่นซ้ำได้ไม่เบื่อ",
      academic_4_code: "HIDDEN-DOM-99",
      academic_4_explain: "ดู Source code หน้าเว็บและลองตรวจ Console log",
      academic_5_path: "16-RRDDRRULLDDRRD",
      academic_5_explain: "ลองเดินหลายเส้นทางและเทียบจำนวนก้าวในตาราง",
      attitude_1: "อยากเป็น GPU เพราะชอบงานที่ประมวลผลภาพและทำงานหลายอย่างพร้อมกัน",
      attitude_2: "ห้ามดูถูกไอเดียของเพื่อนในทีมไม่ว่าไอเดียนั้นจะฟังดูแปลกแค่ไหน",
      attitude_3: "ดูว่าคำตอบมีประสบการณ์ส่วนตัวจริงไหม และลองให้ผู้ตอบอธิบายคำศัพท์ที่เขียนมา",
      attitude_4: "จด Error ที่เจอ ลองค้นหาสาเหตุ และจัดลำดับความสำคัญของงานที่ต้องส่งก่อน",
      attitude_5: "ส่งไฟล์งานผิดเป็นรูปแมวแทนไฟล์สไลด์พรีเซนต์หน้าห้อง",
      video_url: "https://youtu.be/dQw4w9WgXcQ",
    },
  },
  {
    id: "LJ0003",
    email: "fahsai.iot@gmail.com",
    googleName: "Fahsai N.",
    submittedAt: "2026-12-23 21:10:33",
    updatedAt: "2026-12-23 21:10:33",
    status: "pending",
    score: null,
    reviewerNotes: "",
    photoUrl: "",
    consents: { privacy: true, health: true, guardian: true, media: true },
    values: {
      firstName: "ฟ้าใส",
      lastName: "นภาลัย",
      nickname: "ฟ้า",
      phone: "0834567890",
      birthdate: "3/1/2553",
      school: "โรงเรียนสาธิตมหาวิทยาลัยเกษตรศาสตร์",
      grade: "ม.4",
      track: "วิทย์-คณิต",
      guardianName: "สมพร นภาลัย",
      guardianPhone: "0843334455",
      allergy: "ไม่แพ้",
      allergyDetail: "",
      condition: "หอบหืดเล็กน้อย พกยาพ่นติดตัว",
      diet: "มังสวิรัติ",
      shirt: "S",
      dream: "ทำระบบรดน้ำต้นไม้อัตโนมัติที่วัดความชื้นและแจ้งเตือนผ่านเว็บ",
      why: "เพิ่งเริ่มเขียนโค้ด อยากลองทำโครงงานจริงจังและปรึกษาพี่ๆ",
      academic_1_code: "DREAM-LAB-404",
      academic_1_explain: "เปิดไฟล์รูปด้วย Text editor และเครื่องมือตรวจ EXIF",
      academic_2_code: "ZRN-8A1F-K29C",
      academic_2_explain: "คัดกรองด้วยสูตรใน Google Sheets จนเหลือ 8 แถวที่ตรงเงื่อนไขทั้งหมด",
      academic_3_answer: "หัวข้อ: IoT — สนใจการใช้โปรโตคอล MQTT ในการส่งข้อมูลจากเซนเซอร์ขนาดเล็กที่ใช้พลังงานต่ำ",
      academic_4_code: "HIDDEN-DOM-99",
      academic_4_explain: "Inspect หน้าเว็บแล้วเจอ attribute ที่ซ่อนอยู่",
      academic_5_path: "15-RRDDRRULLDDRU",
      academic_5_explain: "วาดกราฟเส้นทางบนกระดาษแล้วไล่หาทางที่สั้นที่สุด",
      attitude_1: "อยากเป็น Raspberry Pi เพราะตัวเล็กแต่ทำโปรเจกต์ได้หลากหลาย",
      attitude_2: "นอนพักผ่อนให้เพียงพอในค่าย เพื่อจะได้มีแรงลุยกิจกรรมวันถัดไป",
      attitude_3: "สังเกตภาษาที่สมบูรณ์ผิดปกติและขาดมุมมองจากประสบการณ์จริง",
      attitude_4: "ตั้งสติ อ่านข้อความแจ้งเตือนช้าๆ และขอความช่วยเหลือเมื่อติดอยู่นานเกินไป",
      attitude_5: "ตั้งนาฬิกาปลุกเป็นเสียงไก่ขันแล้วลืมปิดเสียงตอนเข้าห้องสมุด",
      video_url: "https://www.youtube.com/watch?v=9bZkp7q19f0",
    },
  },
  {
    id: "LJ0004",
    email: "tonkla.sec@gmail.com",
    googleName: "Tonkla R.",
    submittedAt: "2026-12-24 09:05:19",
    updatedAt: "2026-12-24 09:05:19",
    status: "waitlist",
    score: 71,
    reviewerNotes: "พื้นฐานดี แต่อธิบายวิธีคิดข้อ 4 ค่อนข้างสั้น",
    photoUrl: "",
    consents: { privacy: true, health: true, guardian: true, media: true },
    values: {
      firstName: "ต้นกล้า",
      lastName: "รักษ์ไทย",
      nickname: "กล้า",
      phone: "0856789012",
      birthdate: "19/11/2551",
      school: "โรงเรียนหอวัง",
      grade: "ม.5",
      track: "ศิลป์-คำนวณ",
      guardianName: "มานะ รักษ์ไทย",
      guardianPhone: "0874445566",
      allergy: "ไม่แพ้",
      allergyDetail: "",
      condition: "",
      diet: "ฮาลาล",
      shirt: "XL",
      dream: "สร้างเครื่องมือจำลองการป้องกันเว็บจากช่องโหว่พื้นฐานสำหรับนักเรียน",
      why: "สนใจสาย Cybersecurity และอยากรู้จักพี่ๆ ภาควิชาวิทยาการคอมพิวเตอร์",
      academic_1_code: "DREAM-LAB-404",
      academic_1_explain: "ตรวจสอบไฟล์ภาพด้วย strings และ exiftool",
      academic_2_code: "ZRN-8A1F-K29C",
      academic_2_explain: "เขียนสคริปต์ Node.js อ่าน CSV แล้วกรองตามเงื่อนไข",
      academic_3_answer: "หัวข้อ: Network & Cybersecurity — สนใจเรื่อง Zero Trust Architecture ที่ตรวจสอบสิทธิ์ทุกคำขอแทนการเชื่อใจเครือข่ายภายใน",
      academic_4_code: "HIDDEN-DOM-99",
      academic_4_explain: "เปิด View Page Source แล้วค้นหาคีย์เวิร์ด",
      academic_5_path: "14-RRDDRRULLDDR",
      academic_5_explain: "ใช้ A* search หาทางสั้นสุด",
      attitude_1: "อยากเป็น Firewall เพราะช่วยคัดกรองสิ่งแปลกปลอมและปกป้องระบบ",
      attitude_2: "ช่วยกันรักษาความสะอาดพื้นที่ส่วนกลางของค่าย",
      attitude_3: "เทียบกับคำตอบอื่นและถามคำถามต่อยอดเพื่อวัดความเข้าใจจริง",
      attitude_4: "แบ่งเวลา 15 นาทีลองแก้เอง ถ้าไม่ได้ให้รีบถามเพื่อไม่ให้กระทบเดดไลน์",
      attitude_5: "เผลอพิมพ์คำสั่งลบโฟลเดอร์ผิดแต่โชคดีที่เพิ่ง git commit ไปก่อนหน้านั้น 1 นาที",
      video_url: "https://youtu.be/9bZkp7q19f0",
    },
  },
];

const mockUsers: AdminUser[] = MOCK_USERS_INITIAL.map((u) => ({ ...u }));
let mockApplicants: ApplicantRecord[] = MOCK_APPLICANTS_INITIAL.map((a) => ({
  ...a,
  values: { ...a.values },
  consents: { ...a.consents },
}));

/** บทบาทจำลองสำหรับพรีวิว UI ในโหมด Mock เท่านั้น (ไม่ใช้ใน Production) */
let mockCurrentRole: UserRole = "admin";

export function setMockPreviewRole(role: UserRole) {
  mockCurrentRole = role;
}

export function getMockPreviewRole(): UserRole {
  return mockCurrentRole;
}

let mockDeleted: ApplicantRecord[] = [];
const mockHistory: (AuditEntry & { id: string })[] = [];
let mockSettings: CampSettings = { open: true, closeAt: "2027-01-24", announce: false, confirmBy: "2027-02-05" };

const mockNow = () => new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 19).replace("T", " ");

const mockLog = (id: string, action: string, detail = "") =>
  mockHistory.unshift({ id, at: mockNow(), actor: `preview.${mockCurrentRole}@ku.th`, role: mockCurrentRole, action, detail });

const mockWaiting = () =>
  mockApplicants.filter((a) => a.status === "waitlist").sort((a, b) => (a.waitlistRank ?? 1e9) - (b.waitlistRank ?? 1e9));

const mockRerank = (queue: ApplicantRecord[]) => {
  const ranks = new Map(queue.map((a, i) => [a.id, i + 1]));
  mockApplicants = mockApplicants.map((a) => ({ ...a, waitlistRank: ranks.get(a.id) ?? null }));
};
mockRerank(mockWaiting());

const delay = (ms = 180) => new Promise((r) => setTimeout(r, ms));

export const mockAdminService: AdminApiService = {
  isMock: true,

  async getSession(): Promise<AdminSession> {
    await delay(80);
    return {
      isMock: true,
      user: {
        email: `preview.${mockCurrentRole}@ku.th`,
        name: `โหมดตัวอย่าง (${mockCurrentRole})`,
        role: mockCurrentRole,
      },
    };
  },

  async getDashboardStats(): Promise<DashboardStats> {
    await delay();
    const byStatus: Record<ApplicationStatus, number> = {
      pending: 0,
      reviewing: 0,
      accepted: 0,
      waitlist: 0,
      rejected: 0,
    };
    const gradeMap = new Map<string, number>();
    const trackMap = new Map<string, number>();
    let scoreSum = 0;
    let scoredCount = 0;

    for (const a of mockApplicants) {
      byStatus[a.status]++;
      const g = a.values.grade || "ไม่ระบุ";
      gradeMap.set(g, (gradeMap.get(g) ?? 0) + 1);
      const t = a.values.track || "ไม่ระบุ";
      trackMap.set(t, (trackMap.get(t) ?? 0) + 1);
      if (typeof a.score === "number") {
        scoreSum += a.score;
        scoredCount++;
      }
    }

    const recentApplicants = [...mockApplicants]
      .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
      .slice(0, 5);

    return {
      totalApplicants: mockApplicants.length,
      byStatus,
      byGrade: Array.from(gradeMap.entries()).map(([label, count]) => ({ label, count })),
      byTrack: Array.from(trackMap.entries()).map(([label, count]) => ({ label, count })),
      averageScore: scoredCount > 0 ? Math.round((scoreSum / scoredCount) * 10) / 10 : null,
      scoredCount,
      byConfirmation: confirmationsOf(mockApplicants),
      recentApplicants,
    };
  },

  async listApplicants(query: ApplicantQuery = {}) {
    await delay();
    const q = (query.search ?? "").trim().toLowerCase();
    let items = withDuplicates(mockApplicants).filter((a) => {
      if (query.status && query.status !== "all" && a.status !== query.status) return false;
      if (query.grade && query.grade !== "all" && a.values.grade !== query.grade) return false;
      if (query.province && query.province !== "all" && a.values.province !== query.province) return false;
      if (query.confirmation && query.confirmation !== "all" && (a.status !== "accepted" || (a.confirmation || "waiting") !== query.confirmation)) return false;
      if (query.duplicatesOnly && !a.duplicates?.length) return false;
      if (!q) return true;
      const hay = [
        a.id,
        a.email,
        a.values.firstName,
        a.values.lastName,
        a.values.nickname,
        a.values.school,
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });

    const sort = query.sort ?? "newest";
    items = [...items].sort((a, b) => {
      if (sort === "oldest") return a.submittedAt.localeCompare(b.submittedAt);
      if (sort === "id_asc") return a.id.localeCompare(b.id);
      if (sort === "rank_asc") return (a.waitlistRank ?? 1e9) - (b.waitlistRank ?? 1e9);
      if (sort === "score_desc") return (b.score ?? -1) - (a.score ?? -1);
      if (sort === "score_asc") return (a.score ?? 999) - (b.score ?? 999);
      return b.submittedAt.localeCompare(a.submittedAt);
    });

    return { items, total: items.length };
  },

  async getApplicant(id: string) {
    await delay();
    return withDuplicates(mockApplicants).find((a) => a.id === id) ?? null;
  },

  async updateApplicantReview(id: string, patch: ReviewPatch) {
    await delay();
    const idx = mockApplicants.findIndex((a) => a.id === id);
    if (idx < 0) throw new Error("ไม่พบใบสมัครที่ต้องการอัปเดต");
    mockApplicants[idx] = {
      ...mockApplicants[idx],
      ...(patch.score !== undefined ? { score: patch.score } : {}),
      ...(patch.reviewerNotes !== undefined ? { reviewerNotes: patch.reviewerNotes } : {}),
    };
    mockLog(id, "ให้คะแนน");
    return mockApplicants[idx];
  },

  async updateApplicantStatus(id: string, status: ApplicationStatus, waitlistRank?: number) {
    await delay();
    const idx = mockApplicants.findIndex((a) => a.id === id);
    if (idx < 0) throw new Error("ไม่พบใบสมัครที่ต้องการอัปเดต");
    const queue = mockWaiting().filter((a) => a.id !== id);
    const position = waitlistRank ?? mockApplicants[idx].waitlistRank ?? queue.length + 1;
    mockApplicants[idx] = { ...mockApplicants[idx], status };
    if (status === "waitlist") queue.splice(position - 1, 0, mockApplicants[idx]);
    mockRerank(queue);
    mockLog(id, "เปลี่ยนสถานะ", status);
    return mockApplicants[idx];
  },

  async updateApplicantValues(id: string, values: Record<string, string>) {
    await delay();
    const idx = mockApplicants.findIndex((a) => a.id === id);
    if (idx < 0) throw new Error("ไม่พบใบสมัครที่ต้องการแก้ไข");
    mockApplicants[idx] = {
      ...mockApplicants[idx],
      values: { ...mockApplicants[idx].values, ...values },
      updatedAt: new Date().toISOString().slice(0, 19).replace("T", " "),
    };
    mockLog(id, "แก้ไขคำตอบ", Object.keys(values).join(", "));
    return mockApplicants[idx];
  },

  async deleteApplicant(id: string) {
    await delay();
    const gone = mockApplicants.find((a) => a.id === id);
    if (gone) mockDeleted = [{ ...gone, deletedAt: mockNow(), deletedBy: `preview.${mockCurrentRole}@ku.th` }, ...mockDeleted];
    mockApplicants = mockApplicants.filter((a) => a.id !== id);
    mockRerank(mockWaiting());
  },

  async listDeleted() {
    await delay();
    return mockDeleted;
  },

  async getHistory(id: string) {
    await delay();
    return mockHistory.filter((h) => h.id === id);
  },

  async expireLate() {
    await delay();
    return { ids: [] };
  },

  async promoteWaitlist(confirmBy: string) {
    await delay();
    const first = mockWaiting()[0];
    if (!first) throw new Error("ไม่มีตัวสำรองเหลืออยู่");
    mockApplicants = mockApplicants.map((a) => (a.id === first.id ? { ...a, status: "accepted", confirmBy } : a));
    mockRerank(mockWaiting());
    mockLog(first.id, "เรียกตัวสำรอง");
    return mockApplicants.find((a) => a.id === first.id)!;
  },

  async getSettings() {
    await delay();
    return mockSettings;
  },

  async updateSettings(patch: Partial<CampSettings>) {
    await delay();
    mockSettings = { ...mockSettings, ...patch };
    return mockSettings;
  },

  async listUsers() {
    await delay();
    return [...mockUsers];
  },

  async updateUserRole(userId: string, role: UserRole) {
    await delay();
    const idx = mockUsers.findIndex((u) => u.id === userId);
    if (idx < 0) throw new Error("ไม่พบผู้ใช้งาน");
    mockUsers[idx] = { ...mockUsers[idx], role };
    return mockUsers[idx];
  },
};

import type { ApplicationStatus, Confirmation, UserRole } from "./types";

export const ROLE_LABELS: Record<UserRole, string> = {
  applicant: "ผู้สมัคร (Applicant)",
  reader: "ผู้อ่านใบสมัคร (Reader)",
  selector: "ผู้คัดเลือก (Selector)",
  admin: "ผู้ดูแลระบบ (Admin)",
};

export const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  applicant: "สิทธิ์เริ่มต้นสำหรับการเข้าสู่ระบบครั้งแรก ไม่สามารถเข้าถึงหน้าจัดการผู้สมัคร",
  reader: "ดูข้อมูลผู้สมัครและคำตอบทั้งหมดได้เท่านั้น",
  selector: "ดูใบสมัคร ให้คะแนน และบันทึกความเห็นผู้คัดเลือกได้",
  admin: "จัดการทั้งหมด แก้ไข/ลบใบสมัคร ตัดสินผลการคัดเลือก และจัดการบทบาทผู้ใช้",
};

export const STATUS_LABELS: Record<ApplicationStatus, string> = {
  pending: "รอตรวจ",
  reviewing: "กำลังพิจารณา",
  accepted: "ผ่านการคัดเลือก",
  waitlist: "สำรอง",
  rejected: "ไม่ผ่านการคัดเลือก",
};

export const CONFIRMATION_LABELS: Record<Confirmation, string> = {
  "": "ยังไม่ตอบรับสิทธิ์",
  confirmed: "ยืนยันสิทธิ์แล้ว",
  declined: "สละสิทธิ์แล้ว",
  expired: "เลยกำหนดยืนยัน",
};

/**
 * การตรวจสอบสิทธิ์ฝั่ง UI เท่านั้น
 * ระบบจริงต้องตรวจสอบสิทธิ์ซ้ำฝั่ง Backend / API Route ทุกครั้ง
 */
export const canAccessAdmin = (role: UserRole): boolean =>
  role === "reader" || role === "selector" || role === "admin";

export const canScoreApplicant = (role: UserRole): boolean =>
  role === "selector" || role === "admin";

export const canDecideStatus = (role: UserRole): boolean =>
  role === "admin";

export const canEditOrDeleteApplicant = (role: UserRole): boolean =>
  role === "admin";

export const canManageUsers = (role: UserRole): boolean =>
  role === "admin";

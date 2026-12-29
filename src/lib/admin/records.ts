import { consents } from "@/form";
import { answerFields, columnOf, fileFields, fromStored, photoField } from "./fields";
import type { ApplicantQuery, ApplicantRecord, ApplicationStatus, Confirmation, DashboardStats, Duplicate } from "./types";

export type Row = Record<string, string>;

const COL = {
  status: "ระบบ: สถานะ",
  score: "ระบบ: คะแนน",
  notes: "ระบบ: ความเห็นผู้คัดเลือก",
  rank: "ระบบ: ลำดับสำรอง",
  answer: "ระบบ: ตอบรับสิทธิ์",
  answerAt: "ระบบ: ตอบรับเมื่อ",
  confirmBy: "ระบบ: ยืนยันภายใน",
  deletedAt: "ระบบ: ลบเมื่อ",
  deletedBy: "ระบบ: ลบโดย",
};

const STATUS: Record<string, ApplicationStatus> = {
  รอตรวจ: "pending",
  กำลังพิจารณา: "reviewing",
  ผ่านการคัดเลือก: "accepted",
  สำรอง: "waitlist",
  ไม่ผ่านการคัดเลือก: "rejected",
};
const ANSWER: Record<string, Confirmation> = { ยืนยันสิทธิ์: "confirmed", สละสิทธิ์: "declined", หมดเวลายืนยัน: "expired" };

const numberOrNull = (text?: string) => (text && Number.isFinite(Number(text)) ? Number(text) : null);

export function toRecord(row: Row): ApplicantRecord {
  const id = row["เลขที่"] ?? "";
  const hasPhoto = Boolean(photoField && row[columnOf(photoField)]);
  return {
    id,
    email: row["อีเมล"] ?? "",
    googleName: row["ชื่อบัญชี Google"] ?? "",
    submittedAt: row["ส่งครั้งแรก"] ?? "",
    updatedAt: row["แก้ไขล่าสุด"] ?? "",
    status: STATUS[row[COL.status]] ?? "pending",
    score: numberOrNull(row[COL.score]),
    reviewerNotes: row[COL.notes] ?? "",
    values: Object.fromEntries(answerFields.filter((f) => columnOf(f) in row).map((f) => [f.id, fromStored(f, row[columnOf(f)])])),
    photoUrl: hasPhoto ? `/api/admin/applicants/${encodeURIComponent(id)}/photo` : undefined,
    files: fileFields.filter((f) => row[columnOf(f)]).map((f) => f.id),
    consents: Object.fromEntries(consents.map((c) => [c.id, row[c.short] === "ใช่"])),
    waitlistRank: numberOrNull(row[COL.rank]),
    confirmation: ANSWER[row[COL.answer]] ?? "",
    confirmationAt: row[COL.answerAt] ?? "",
    confirmBy: row[COL.confirmBy] ?? "",
    deletedAt: row[COL.deletedAt] || undefined,
    deletedBy: row[COL.deletedBy] || undefined,
  };
}

const plain = (text = "") => text.normalize("NFC").toLowerCase().replace(/[\s.\-]/g, "").replace(/^(เด็กชาย|เด็กหญิง|นางสาว|นาย|ดช|ดญ|นส)/, "");

export function duplicatesOf(a: ApplicantRecord, all: ApplicantRecord[]): Duplicate[] {
  const v = a.values;
  const first = plain(v.firstName);
  const last = plain(v.lastName);
  const out: Duplicate[] = [];
  for (const b of all) {
    if (b.id === a.id || b.email === a.email) continue;
    const w = b.values;
    const sameFirst = Boolean(first) && first === plain(w.firstName);
    const sameLast = Boolean(last) && last === plain(w.lastName);
    const reasons: string[] = [];
    if (sameFirst && sameLast) reasons.push("ชื่อ-นามสกุล");
    if (v.phone && v.phone === w.phone) reasons.push("เบอร์โทร");
    const sameBirthdate = Boolean(v.birthdate) && v.birthdate === w.birthdate;
    const sameGuardian = Boolean(v.guardianPhone) && v.guardianPhone === w.guardianPhone;
    if (sameBirthdate && (reasons.length || sameFirst || sameLast || sameGuardian)) reasons.push("วันเกิด");
    if (reasons.length) out.push({ id: b.id, reasons });
  }
  return out;
}

export const withDuplicates = (items: ApplicantRecord[]) => items.map((a) => ({ ...a, duplicates: duplicatesOf(a, items) }));

export function queryApplicants(all: ApplicantRecord[], query: ApplicantQuery) {
  const q = (query.search ?? "").trim().toLowerCase();
  const items = all.filter((a) => {
    if (query.status && query.status !== "all" && a.status !== query.status) return false;
    if (query.grade && query.grade !== "all" && a.values.grade !== query.grade) return false;
    if (query.province && query.province !== "all" && a.values.province !== query.province) return false;
    if (query.duplicatesOnly && !a.duplicates?.length) return false;
    if (query.confirmation && query.confirmation !== "all" && (a.status !== "accepted" || (a.confirmation || "waiting") !== query.confirmation)) return false;
    const { firstName, lastName, nickname, school } = a.values;
    return !q || [a.id, a.email, `${firstName} ${lastName}`, nickname, school].join(" ").toLowerCase().includes(q);
  });
  const sort = query.sort ?? "newest";
  return items.sort((a, b) => {
    if (sort === "oldest") return a.submittedAt.localeCompare(b.submittedAt);
    if (sort === "id_asc") return a.id.localeCompare(b.id);
    if (sort === "score_desc") return (b.score ?? -1) - (a.score ?? -1);
    if (sort === "score_asc") return (a.score ?? 999) - (b.score ?? 999);
    if (sort === "rank_asc") return (a.waitlistRank ?? 1e9) - (b.waitlistRank ?? 1e9);
    return b.submittedAt.localeCompare(a.submittedAt);
  });
}

function tally(items: ApplicantRecord[], id: string) {
  const counts = new Map<string, number>();
  for (const a of items) {
    const label = a.values[id] || "ไม่ระบุ";
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  return [...counts].map(([label, count]) => ({ label, count })).sort((a, b) => a.label.localeCompare(b.label, "th"));
}

export function confirmationsOf(items: ApplicantRecord[]): DashboardStats["byConfirmation"] {
  const out = { waiting: 0, confirmed: 0, declined: 0, expired: 0 };
  for (const a of items) if (a.status === "accepted") out[a.confirmation || "waiting"]++;
  return out;
}

export function statsOf(items: ApplicantRecord[]): DashboardStats {
  const byStatus: DashboardStats["byStatus"] = { pending: 0, reviewing: 0, accepted: 0, waitlist: 0, rejected: 0 };
  for (const a of items) byStatus[a.status]++;
  const byConfirmation = confirmationsOf(items);
  const scores = items.flatMap((a) => (a.score === null ? [] : [a.score]));
  return {
    totalApplicants: items.length,
    byStatus,
    byConfirmation,
    byGrade: tally(items, "grade"),
    byTrack: tally(items, "track"),
    averageScore: scores.length ? Math.round((scores.reduce((x, y) => x + y, 0) / scores.length) * 10) / 10 : null,
    scoredCount: scores.length,
    recentApplicants: queryApplicants([...items], {}).slice(0, 5),
  };
}

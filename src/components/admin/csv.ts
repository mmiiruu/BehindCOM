import { display } from "@/form";
import { columnOf, summaryFields } from "@/lib/admin/fields";
import { CONFIRMATION_LABELS, STATUS_LABELS } from "@/lib/admin/permissions";
import type { ApplicantRecord } from "@/lib/admin/types";
import { today } from "./ui";

const COLUMNS: [string, (a: ApplicantRecord) => string | number | null | undefined][] = [
  ["เลขที่", (a) => a.id],
  ["สถานะ", (a) => STATUS_LABELS[a.status]],
  ["ลำดับสำรอง", (a) => a.waitlistRank],
  ["การยืนยันสิทธิ์", (a) => (a.status === "accepted" ? CONFIRMATION_LABELS[a.confirmation ?? ""] : "")],
  ["คะแนน", (a) => a.score],
  ["ส่งเมื่อ", (a) => a.submittedAt],
  ["อีเมล", (a) => a.email],
  ...summaryFields.map((f): (typeof COLUMNS)[number] => [columnOf(f), (a) => display(f, a.values[f.id])]),
];

function cell(value: string | number | null | undefined) {
  const text = String(value ?? "");
  // กันไม่ให้โปรแกรมตารางเอาคำตอบของน้องไปรันเป็นสูตร
  return `"${(/^[=+\-@\t\r]/.test(text) ? `'${text}` : text).replaceAll('"', '""')}"`;
}

/** ข้อมูลสรุปของใบที่ให้มา คำตอบโจทย์ฉบับเต็มอยู่ใน Google Sheet */
export function downloadCsv(items: ApplicantRecord[]) {
  const lines = [COLUMNS.map(([name]) => cell(name)), ...items.map((a) => COLUMNS.map(([, get]) => cell(get(a))))];
  // BOM นำหน้าให้ Excel อ่านภาษาไทยถูก
  const url = URL.createObjectURL(new Blob([`\ufeff${lines.map((l) => l.join(",")).join("\r\n")}`], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `lhangjor-applications-${today()}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

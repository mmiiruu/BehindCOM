import { MONTHS } from "@/form";

export const MONTHS_SHORT = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];

const parts = (iso: string) => iso.split("-").map(Number);

/** "2027-02-11" เป็น "11 กุมภาพันธ์ 2570" */
export function dayText(iso: string, months = MONTHS) {
  const [y, m, d] = parts(iso);
  return `${d} ${months[m - 1]} ${y + 543}`;
}

/** "3–24 มกราคม 2570" ถ้าคนละเดือนจะบอกเต็มทั้งสองวัน */
export function rangeText({ start, end }: { start: string; end: string }, months = MONTHS, dash = "–") {
  if (start === end) return dayText(start, months);
  if (start.slice(0, 7) === end.slice(0, 7)) return `${parts(start)[2]}${dash}${dayText(end, months)}`;
  return `${dayText(start, months)} ${dash} ${dayText(end, months)}`;
}

/** "2026-12-22 17:30:12" เป็น "22 ธันวาคม 2569 เวลา 17:30 น." */
export function stampText(at: string) {
  const m = /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2})/.exec(at);
  return m ? `${dayText(m[1])} เวลา ${m[2]} น.` : at;
}

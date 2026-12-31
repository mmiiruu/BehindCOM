import { display, isVisible, MONTHS, steps, validate, type Field, type Values } from "@/form";

export const allFields = steps.flatMap((s) => s.fields);
export const answerFields = allFields.filter((f) => f.type !== "photo" && f.type !== "file");
export const fileFields = allFields.filter((f) => f.type === "file");
export const photoField = allFields.find((f) => f.type === "photo");
export const provinceOptions = allFields.find((f) => f.id === "province")?.options ?? [];

export const columnOf = (f: Field) => f.column ?? f.label;

const SUMMARY_IDS = ["prefix", "firstName", "lastName", "nickname", "phone", "birthdate", "school", "province", "grade", "track", "guardianPhone"];
export const summaryFields = answerFields.filter((f) => SUMMARY_IDS.includes(f.id) && !f.sensitive);

export function toStored(f: Field, value: string) {
  // น้องอาจวางลิงก์แบบไม่มี https:// นำหน้า ถ้าไม่เติม ลิงก์ในหน้า admin จะเปิดไม่ได้
  if (f.type === "youtube" && value && !/^https?:\/\//.test(value)) return `https://${value}`;
  return f.type === "tel" ? value.replace(/[\s-]/g, "") : display(f, value);
}

export function fromStored(f: Field, stored = "") {
  if (f.type !== "birthdate" || !stored) return stored;
  const [d, month, y] = stored.split(" ");
  const m = MONTHS.indexOf(month) + 1;
  return m && y ? `${Number(d)}/${m}/${y}` : stored;
}

function problemOf(f: Field, values: Values) {
  const value = values[f.id] ?? "";
  if (f.type === "birthdate" && !/^\d{1,2}\/\d{1,2}\/25\d{2}$/.test(value)) return "วันเกิดต้องเป็น วัน/เดือน/ปี พ.ศ. เช่น 14/5/2552";
  if (f.maxLength && value.length > f.maxLength) return `ยาวเกิน ${f.maxLength} ตัวอักษร`;
  const message = validate(f, values);
  if (message) return message;
  return value && isVisible(f, values) && f.options && !f.options.includes(value) ? "เลือกจากตัวเลือกที่มี" : "";
}

export function planEdit(current: Values, patch: Values) {
  const next: Values = { ...current };
  for (const f of answerFields) if (f.id in patch) next[f.id] = patch[f.id].trim();
  for (const f of answerFields) if (!isVisible(f, next)) next[f.id] = "";

  const changed = answerFields.filter((f) => (next[f.id] ?? "") !== (current[f.id] ?? ""));
  const ids = new Set(changed.map((f) => f.id));
  const problems: Record<string, string> = {};
  for (const f of answerFields) {
    if (!ids.has(f.id) && !(f.showIf && ids.has(f.showIf.id))) continue;
    const message = problemOf(f, next);
    if (message) problems[f.id] = message;
  }
  return { changed, next, problems };
}

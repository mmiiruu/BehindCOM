/** ขนาดไฟล์เอกสารที่รับ ถ้าเปลี่ยน ต้องแก้ MAX_DOC_BYTES ใน apps-script/Code.gs และข้อความใน src/form.ts ด้วย */
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
/** ใหญ่กว่านี้แบ่งส่งทีละส่วน */
export const DIRECT_BYTES = 2.5 * 1024 * 1024;
/** ความยาว base64 ต่อส่วน ต้องหาร 4 ลงตัว */
export const PART_CHARS = 3_000_000;
export const MAX_PARTS = Math.ceil((Math.ceil(MAX_FILE_BYTES / 3) * 4) / PART_CHARS);

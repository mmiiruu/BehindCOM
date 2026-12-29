/** ตัวอักษรแรกของชื่อ ข้ามสระหน้าของไทย (เ แ โ ใ ไ) "เกศินี" จึงได้ "ก" */
const initial = (name: string) => (name.trim().replace(/^[เแโใไ]+/, "").charAt(0) || "?").toUpperCase();

export const Avatar = ({ user }: { user: { name: string; email: string } }) => (
  <span className="avatar" aria-hidden="true">{initial(user.name || user.email)}</span>
);

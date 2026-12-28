"use client";

import { Fragment, useState } from "react";
import { useViewer } from "@/components/admin/AdminShell";
import { Empty, Freshness, Head, Loading, Problem, when } from "@/components/admin/ui";
import { ask } from "@/components/Feedback";
import { update } from "@/lib/admin/cache";
import { useUsers } from "@/lib/admin/data";
import { canManageUsers, ROLE_DESCRIPTIONS, ROLE_LABELS } from "@/lib/admin/permissions";
import { adminService } from "@/lib/admin/service";
import type { AdminUser, UserRole } from "@/lib/admin/types";

const ROLES: UserRole[] = ["applicant", "reader", "selector", "admin"];
const RANK: Record<UserRole, number> = { admin: 0, selector: 1, reader: 2, applicant: 3 };

export default function AdminUsersPage() {
  const viewer = useViewer();
  const { data: users, reload, ...state } = useUsers();
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState("");

  if (viewer.known && !canManageUsers(viewer.role))
    return <Empty title="หน้านี้สำหรับผู้ดูแลระบบ"><p className="card__sub">ถ้าต้องการเปลี่ยนบทบาทของใคร ให้แจ้งผู้ดูแลระบบ</p></Empty>;

  const changeRole = async (user: AdminUser, role: UserRole) => {
    if (role === "admin") {
      const sure = await ask({ title: "ให้เป็นผู้ดูแลระบบ?", text: `${user.email} จะลบใบสมัคร ตัดสินผล และเปลี่ยนบทบาทคนอื่นได้`, ok: "ให้สิทธิ์" });
      if (!sure) return;
    }
    setSaving(user.id);
    setNotice("");
    try {
      const saved = await adminService.updateUserRole(user.id, role);
      update<AdminUser[]>("users", (all) => all?.map((u) => (u.id === saved.id ? saved : u)));
      setNotice(`${saved.email} เป็น${ROLE_LABELS[saved.role]}แล้ว`);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "เปลี่ยนบทบาทไม่สำเร็จ");
    } finally {
      setSaving("");
    }
  };

  const q = search.trim().toLowerCase();
  const shown = users
    ?.filter((u) => !q || `${u.name} ${u.email}`.toLowerCase().includes(q))
    .sort((a, b) => RANK[a.role] - RANK[b.role] || b.lastLoginAt.localeCompare(a.lastLoginAt));

  return (
    <>
      <Head title="ทีมงาน" note="ให้เพื่อนเข้าสู่ระบบที่เว็บนี้ก่อน 1 ครั้ง ชื่อจึงจะขึ้นให้เลือกบทบาท">
        <Freshness {...state} reload={() => void reload()} />
      </Head>
      <div className="toolbar">
        <input className="input input--search" type="search" aria-label="ค้นหาบัญชี" placeholder="ชื่อหรืออีเมล" value={search} onChange={(e) => setSearch(e.target.value)} />
        <p className="count" role="status">{notice}</p>
      </div>
      {shown?.length ? (
        <div className="table-wrap">
          <table className="table table--still">
            <thead><tr><th scope="col">บัญชี</th><th scope="col">บทบาท</th><th scope="col">เข้าล่าสุด</th></tr></thead>
            <tbody>
              {shown.map((u) => {
                const self = u.email.toLowerCase() === viewer.email.toLowerCase();
                return (
                  <tr key={u.id}>
                    <td className="who"><b>{u.name || u.email}</b><small>{u.email}</small></td>
                    <td>
                      {self ? (
                        <>{ROLE_LABELS[u.role]} <span className="field__hint">(คุณ)</span></>
                      ) : (
                        <select className="input" aria-label={`บทบาทของ ${u.email}`} value={u.role} disabled={!viewer.known || !!saving} onChange={(e) => changeRole(u, e.target.value as UserRole)}>
                          {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                        </select>
                      )}
                      {saving === u.id && <span className="field__hint"> กำลังบันทึก</span>}
                    </td>
                    <td>{when(u.lastLoginAt)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : shown ? (
        <Empty title="ไม่พบบัญชีที่ค้นหา" />
      ) : state.error ? (
        <Problem message={state.error} retry={() => void reload()} />
      ) : (
        <Loading />
      )}
      <section className="card adm-roles">
        <h2 className="card__title">แต่ละบทบาททำอะไรได้</h2>
        <dl className="summary">{ROLES.map((r) => <Fragment key={r}><dt>{ROLE_LABELS[r]}</dt><dd>{ROLE_DESCRIPTIONS[r]}</dd></Fragment>)}</dl>
      </section>
    </>
  );
}

"use client";

import { useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { canManageUsers, ROLE_DESCRIPTIONS, ROLE_LABELS } from "@/lib/admin/permissions";
import { adminService } from "@/lib/admin/service";
import type { AdminUser, UserRole } from "@/lib/admin/types";

const ROLES: UserRole[] = ["applicant", "reader", "selector", "admin"];

export default function AdminUsersPage() {
  return (
    <AdminShell>
      {(user) => <UsersContent currentRole={user.role} currentEmail={user.email} />}
    </AdminShell>
  );
}

function UsersContent({ currentRole, currentEmail }: { currentRole: UserRole; currentEmail: string }) {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const [reloadTick, setReloadTick] = useState(0);

  const reload = () => {
    setLoading(true);
    setError("");
    setReloadTick((t) => t + 1);
  };

  useEffect(() => {
    let active = true;
    adminService
      .listUsers()
      .then((data) => {
        if (!active) return;
        setUsers(data);
        setError("");
      })
      .catch((e) => {
        if (!active) return;
        setError(e instanceof Error ? e.message : "โหลดรายชื่อผู้ใช้งานไม่สำเร็จ");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadTick]);

  const handleRoleChange = async (userId: string, nextRole: UserRole) => {
    if (!canManageUsers(currentRole)) return;
    setUpdatingId(userId);
    setNotice("");
    try {
      const updated = await adminService.updateUserRole(userId, nextRole);
      setUsers((prev) => prev.map((u) => (u.id === userId ? updated : u)));
      setNotice(`อัปเดตบทบาทของ ${updated.email} เป็น ${ROLE_LABELS[nextRole]} แล้ว`);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "อัปเดตบทบาทไม่สำเร็จ");
    } finally {
      setUpdatingId(null);
    }
  };

  const allowEdit = canManageUsers(currentRole);

  return (
    <>
      <div className="adm-head">
        <div>
          <h1>จัดการผู้ใช้งานและสิทธิ์</h1>
          <p>รายชื่อผู้ที่เคยเข้าสู่ระบบและบทบาทในระบบคัดเลือก</p>
        </div>
      </div>

      {!allowEdit && (
        <div className="adm-card" style={{ marginBottom: "var(--space-lg)" }}>
          <p style={{ color: "var(--color-soft)" }}>
            เฉพาะผู้ดูแลระบบ (Admin) เท่านั้นที่สามารถเปลี่ยนบทบาทผู้ใช้งานได้
          </p>
        </div>
      )}

      {notice && (
        <p style={{ marginBottom: "var(--space-md)", color: "var(--color-dawn)" }} role="status">
          {notice}
        </p>
      )}

      {loading ? (
        <div className="adm-state">กำลังโหลดรายชื่อผู้ใช้งาน...</div>
      ) : error ? (
        <div className="adm-state adm-state--error">
          <p>{error}</p>
          <div className="adm-actions-row" style={{ justifyContent: "center" }}>
            <button className="btn btn--quiet btn--small" type="button" onClick={reload}>
              ลองใหม่
            </button>
          </div>
        </div>
      ) : users.length === 0 ? (
        <div className="adm-state">ยังไม่มีผู้ใช้งานในระบบ</div>
      ) : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>ชื่อ</th>
                <th>อีเมล</th>
                <th>บทบาท</th>
                <th>เข้าสู่ระบบล่าสุด</th>
                {allowEdit && <th>เปลี่ยนบทบาท</th>}
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const isSelf = u.email.toLowerCase() === currentEmail.toLowerCase();
                return (
                  <tr key={u.id}>
                    <td>{u.name}</td>
                    <td>{u.email}</td>
                    <td>
                      <span className="adm-badge">{ROLE_LABELS[u.role]}</span>
                    </td>
                    <td>{u.lastLoginAt}</td>
                    {allowEdit && (
                      <td>
                        <select
                          className="adm-select"
                          aria-label={`เปลี่ยนบทบาทของ ${u.email}`}
                          value={u.role}
                          disabled={updatingId === u.id || isSelf}
                          onChange={(e) => handleRoleChange(u.id, e.target.value as UserRole)}
                        >
                          {ROLES.map((r) => (
                            <option key={r} value={r}>
                              {ROLE_LABELS[r]}
                            </option>
                          ))}
                        </select>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <section className="adm-card adm-card--mt">
        <div className="adm-card__head">
          <h2>คำอธิบายบทบาท</h2>
        </div>
        <dl className="adm-dl">
          {ROLES.map((r) => (
            <div className="adm-dl__row" key={r}>
              <dt>{ROLE_LABELS[r]}</dt>
              <dd>{ROLE_DESCRIPTIONS[r]}</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}

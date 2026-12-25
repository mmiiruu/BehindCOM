"use client";

import { useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { adminService } from "@/lib/admin/service";
import type { ApplicantRecord } from "@/lib/admin/types";

export default function AdminDeletedPage() {
  return <AdminShell>{() => <DeletedContent />}</AdminShell>;
}

function DeletedContent() {
  const [items, setItems] = useState<ApplicantRecord[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    adminService
      .listDeleted()
      .then((data) => active && setItems(data))
      .catch((e) => active && setError(e instanceof Error ? e.message : "โหลดรายการไม่สำเร็จ"));
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <div className="adm-head">
        <div>
          <h1>ใบสมัครที่ลบแล้ว</h1>
          <p>ข้อมูลเต็มอยู่ในแท็บ &quot;ลบแล้ว&quot; ของ Google Sheet รูปอยู่ในโฟลเดอร์ย่อย &quot;ลบแล้ว&quot; ใน Drive</p>
        </div>
      </div>
      {error ? (
        <div className="adm-state adm-state--error">{error}</div>
      ) : !items ? (
        <div className="adm-state">กำลังโหลด...</div>
      ) : items.length === 0 ? (
        <div className="adm-state">ยังไม่มีใบสมัครที่ถูกลบ</div>
      ) : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>เลขที่</th>
                <th>ชื่อ-นามสกุล</th>
                <th>โรงเรียน</th>
                <th>อีเมล</th>
                <th>ลบเมื่อ</th>
                <th>ลบโดย</th>
              </tr>
            </thead>
            <tbody>
              {items.map((a) => (
                <tr key={a.id}>
                  <td>{a.id}</td>
                  <td>{a.values.firstName} {a.values.lastName} ({a.values.nickname})</td>
                  <td>{a.values.school}</td>
                  <td>{a.email}</td>
                  <td>{a.deletedAt}</td>
                  <td>{a.deletedBy}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

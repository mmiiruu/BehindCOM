"use client";

import { useEffect, useState } from "react";
import { adminService } from "@/lib/admin/service";
import type { ApplicantRecord, AuditEntry } from "@/lib/admin/types";

export function AuditHistory({ id, version }: { id: string; version: ApplicantRecord }) {
  const [items, setItems] = useState<AuditEntry[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    adminService
      .getHistory(id)
      .then((data) => {
        if (!active) return;
        setItems(data);
        setError("");
      })
      .catch((e) => active && setError(e instanceof Error ? e.message : "โหลดประวัติไม่สำเร็จ"));
    return () => {
      active = false;
    };
  }, [id, version]);

  return (
    <section className="adm-card">
      <div className="adm-card__head">
        <h2>ประวัติการแก้ไข</h2>
      </div>
      {error ? (
        <p className="adm-field-error">{error}</p>
      ) : !items ? (
        <p className="adm-sub">กำลังโหลด...</p>
      ) : items.length === 0 ? (
        <p className="adm-sub">ยังไม่มีประวัติ</p>
      ) : (
        <ul className="adm-log">
          {items.map((h, i) => (
            <li key={`${h.at}-${i}`}>
              <strong>{h.action}</strong>
              <p className="adm-sub">{h.at} · {h.actor} ({h.role})</p>
              {h.detail && <p>{h.detail}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

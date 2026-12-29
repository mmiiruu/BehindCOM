"use client";

import { useHistory } from "@/lib/admin/data";
import { when } from "./ui";

export function AuditHistory({ id }: { id: string }) {
  const { data: items, error } = useHistory(id);
  return (
    <details className="adm-history">
      <summary>ประวัติการแก้ไข{items ? ` (${items.length})` : ""}</summary>
      {items?.length ? (
        <ul>
          {items.map((h, i) => (
            <li key={`${h.at}-${i}`}>
              <b>{h.action}</b>
              <p className="field__hint">{when(h.at)} · {h.actor}</p>
              {h.detail && <p className="adm-pre">{h.detail}</p>}
            </li>
          ))}
        </ul>
      ) : (
        <p className="field__hint">{items ? "ยังไม่มีการแก้ไข" : (error ?? "กำลังโหลด")}</p>
      )}
    </details>
  );
}

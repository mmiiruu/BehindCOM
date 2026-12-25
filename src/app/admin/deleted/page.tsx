"use client";

import { useViewer } from "@/components/admin/AdminShell";
import { Empty, Freshness, fullName, Head, Problem, Skeleton, when } from "@/components/admin/ui";
import { useDeleted } from "@/lib/admin/data";

export default function AdminDeletedPage() {
  const viewer = useViewer();
  const { data: items, reload, ...state } = useDeleted();
  if (viewer.known && viewer.role !== "admin") return <Empty title="หน้านี้สำหรับผู้ดูแลระบบ" />;

  return (
    <>
      <Head title="ที่ลบแล้ว" note={'คำตอบฉบับเต็มอยู่ในแท็บ "ลบแล้ว" ของ Google Sheet'}>
        <Freshness {...state} reload={() => void reload()} />
      </Head>
      {items?.length ? (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>ผู้สมัคร</th><th data-hide="phone">โรงเรียน</th><th>ลบเมื่อ</th></tr></thead>
            <tbody>
              {items.map((a) => (
                <tr key={a.id}>
                  <td><b>{fullName(a)}</b><div className="adm-sub">{a.id} · {a.email}</div></td>
                  <td data-hide="phone">{a.values.school}</td>
                  <td>{when(a.deletedAt)}<div className="adm-sub">{a.deletedBy}</div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : items ? (
        <Empty title="ยังไม่มีใบสมัครที่ถูกลบ"><p>ใบที่ลบจากหน้าผู้สมัครจะมาอยู่ที่นี่</p></Empty>
      ) : state.error ? (
        <Problem message={state.error} retry={() => void reload()} />
      ) : (
        <Skeleton rows={3} />
      )}
    </>
  );
}

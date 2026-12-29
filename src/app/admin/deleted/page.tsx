"use client";

import { useViewer } from "@/components/admin/AdminShell";
import { Empty, Freshness, fullName, Head, Loading, Problem, when } from "@/components/admin/ui";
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
        <div className="table-wrap">
          <table className="table table--still">
            <thead><tr><th scope="col">ผู้สมัคร</th><th scope="col">โรงเรียน</th><th scope="col">ลบเมื่อ</th></tr></thead>
            <tbody>
              {items.map((a) => (
                <tr key={a.id}>
                  <td className="who"><b>{fullName(a)}</b><small>{a.id} · {a.email}</small></td>
                  <td>{a.values.school}</td>
                  <td className="who">{when(a.deletedAt)}<br /><small>{a.deletedBy}</small></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : items ? (
        <Empty title="ยังไม่มีใบสมัครที่ถูกลบ"><p className="card__sub">ใบที่ลบจากหน้าผู้สมัครจะมาอยู่ที่นี่</p></Empty>
      ) : state.error ? (
        <Problem message={state.error} retry={() => void reload()} />
      ) : (
        <Loading />
      )}
    </>
  );
}

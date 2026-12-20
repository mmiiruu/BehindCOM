import { Fragment } from "react";

const WORD = "ค้นหา";

/** ทาสีคำว่า "ค้นหา" ในหัวข้อ เหมือนผลลัพธ์ตอนกดค้นหาคำในหน้าเว็บ */
export function Found({ children }: { children: string }) {
  return children.split(WORD).map((part, i) => (
    <Fragment key={i}>
      {i > 0 && <mark className="found">{WORD}</mark>}
      {part}
    </Fragment>
  ));
}

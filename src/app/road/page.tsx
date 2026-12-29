import { redirect } from "next/navigation";

// หน้าแรกฉบับเก่า ลิงก์ที่เคยส่งไปแล้วให้พากลับหน้าแรก
export default function Page() {
  redirect("/");
}

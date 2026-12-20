import type { Metadata } from "next";
import { RegisterFlow } from "@/components/register/RegisterFlow";
import "./register.css";

export const metadata: Metadata = { title: "สมัครเข้าค่าย" };

export default function RegisterPage() {
  return <RegisterFlow />;
}

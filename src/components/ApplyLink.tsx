import Link from "next/link";
import type { ComponentProps } from "react";
import { camp } from "@/content";

/** ลิงก์ไปใบสมัคร ถ้า camp.applyUrl เป็นเว็บนอกจะเปิดแท็บใหม่ */
export function ApplyLink(props: Omit<ComponentProps<"a">, "href">) {
  const url = camp.applyUrl;
  return url.startsWith("/") ? <Link {...props} href={url} /> : <a {...props} href={url} target="_blank" rel="noopener noreferrer" />;
}

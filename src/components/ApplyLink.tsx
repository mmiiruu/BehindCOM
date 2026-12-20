import Link from "next/link";
import { camp } from "@/content";

export function ApplyLink({ className = "", children = "สมัครเข้าค่าย" }: { className?: string; children?: string }) {
  const url = camp.applyUrl;
  return url.startsWith("/") ? (
    <Link className={`btn ${className}`} href={url}>{children}</Link>
  ) : (
    <a className={`btn ${className}`} href={url} target="_blank" rel="noopener noreferrer">{children}</a>
  );
}

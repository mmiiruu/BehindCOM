import type { ReactNode } from "react";

export function Notice({ tone, role, children }: { tone?: "warn" | "success" | "danger"; role?: "status" | "alert"; children: ReactNode }) {
  return (
    <div className={`notice${tone ? ` notice--${tone}` : ""}`} role={role}>
      <svg aria-hidden="true"><use href="#i-info" /></svg>
      <div className="notice__body">{children}</div>
    </div>
  );
}

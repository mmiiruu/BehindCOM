import { call } from "./sheet";
import type { User } from "./auth";

/**
 * เวอร์ชันของประกาศความเป็นส่วนตัว (PDPA)
 * เปลี่ยนค่านี้ (หรือตั้ง ENV PDPA_VERSION) เมื่อมีการอัปเดตข้อความ PDPA เพื่อให้ผู้สมัครกดยินยอมใหม่
 */
export const CURRENT_PDPA_VERSION = process.env.PDPA_VERSION?.trim() || "2026-01-v1";

export type PdpaConsentRecord = {
  user_id: string;
  email: string;
  consent_version: string;
  accepted: boolean;
  accepted_at: string;
};

export type PdpaStatus = {
  current_version: string;
  accepted: boolean;
  requires_reconsent: boolean;
  latest_consent: PdpaConsentRecord | null;
};

export async function getPdpaStatus(user: User): Promise<PdpaStatus> {
  const r = await call({
    action: "pdpa.status",
    email: user.email,
    name: user.name,
    current_version: CURRENT_PDPA_VERSION,
  });
  return {
    current_version: String(r.current_version ?? CURRENT_PDPA_VERSION),
    accepted: Boolean(r.accepted),
    requires_reconsent: Boolean(r.requires_reconsent),
    latest_consent: (r.latest_consent as PdpaConsentRecord | null) ?? null,
  };
}

export async function savePdpaConsent(
  user: User,
  input: { accepted: boolean; consent_version?: string; user_agent?: string },
): Promise<PdpaStatus> {
  const version = (input.consent_version ?? "").trim() || CURRENT_PDPA_VERSION;
  const r = await call({
    action: "pdpa.consent",
    email: user.email,
    name: user.name,
    consent_version: version,
    current_version: CURRENT_PDPA_VERSION,
    accepted: input.accepted,
    user_agent: input.user_agent ?? "",
  });
  return {
    current_version: String(r.current_version ?? CURRENT_PDPA_VERSION),
    accepted: Boolean(r.accepted),
    requires_reconsent: Boolean(r.requires_reconsent),
    latest_consent: (r.latest_consent as PdpaConsentRecord | null) ?? null,
  };
}

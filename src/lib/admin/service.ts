import { ApiError } from "./cache";
import { mockAdminService } from "./mock";
import type {
  AdminApiService,
  AdminSession,
  AdminUser,
  ApplicantQuery,
  ApplicantRecord,
  ApplicationStatus,
  AuditEntry,
  CampSettings,
  DashboardStats,
  ReviewPatch,
  UserRole,
} from "./types";

async function apiJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    cache: "no-store",
    ...init,
    headers: {
      "content-type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(res.status, (body as { error?: string }).error ?? `คำขอล้มเหลว (HTTP ${res.status})`);
  }
  return body as T;
}

/**
 * บริการเชื่อมต่อ Backend Admin APIs จริง (สำหรับเมื่อทีม Backend พัฒนา Route Handlers แล้ว)
 */
export const liveAdminService: AdminApiService = {
  isMock: false,

  getSession() {
    return apiJson<AdminSession>("/api/admin/me");
  },

  getDashboardStats() {
    return apiJson<DashboardStats>("/api/admin/stats");
  },

  listApplicants(query: ApplicantQuery = {}) {
    const params = new URLSearchParams();
    if (query.search) params.set("search", query.search);
    if (query.status && query.status !== "all") params.set("status", query.status);
    if (query.grade && query.grade !== "all") params.set("grade", query.grade);
    if (query.province && query.province !== "all") params.set("province", query.province);
    if (query.duplicatesOnly) params.set("duplicates", "1");
    if (query.confirmation && query.confirmation !== "all") params.set("confirmation", query.confirmation);
    if (query.sort) params.set("sort", query.sort);
    const qs = params.toString();
    return apiJson<{ items: ApplicantRecord[]; total: number }>(`/api/admin/applicants${qs ? `?${qs}` : ""}`);
  },

  getApplicant(id: string) {
    return apiJson<ApplicantRecord | null>(`/api/admin/applicants/${encodeURIComponent(id)}`);
  },

  updateApplicantReview(id: string, patch: ReviewPatch) {
    return apiJson<ApplicantRecord>(`/api/admin/applicants/${encodeURIComponent(id)}/review`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
  },

  updateApplicantStatus(id: string, status: ApplicationStatus, waitlistRank?: number) {
    return apiJson<ApplicantRecord>(`/api/admin/applicants/${encodeURIComponent(id)}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status, waitlistRank }),
    });
  },

  updateApplicantValues(id: string, values: Record<string, string>) {
    return apiJson<ApplicantRecord>(`/api/admin/applicants/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify({ values }),
    });
  },

  async deleteApplicant(id: string) {
    await apiJson(`/api/admin/applicants/${encodeURIComponent(id)}`, { method: "DELETE" });
  },

  listDeleted() {
    return apiJson<ApplicantRecord[]>("/api/admin/deleted");
  },

  getHistory(id: string) {
    return apiJson<AuditEntry[]>(`/api/admin/applicants/${encodeURIComponent(id)}/history`);
  },

  expireLate() {
    return apiJson<{ ids: string[] }>("/api/admin/waitlist/expire", { method: "POST" });
  },

  promoteWaitlist(confirmBy: string) {
    return apiJson<ApplicantRecord>("/api/admin/waitlist/promote", {
      method: "POST",
      body: JSON.stringify({ confirmBy }),
    });
  },

  getSettings() {
    return apiJson<CampSettings>("/api/admin/settings");
  },

  updateSettings(patch: Partial<CampSettings>) {
    return apiJson<CampSettings>("/api/admin/settings", {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
  },

  listUsers() {
    return apiJson<AdminUser[]>("/api/admin/users");
  },

  updateUserRole(userId: string, role: UserRole) {
    return apiJson<AdminUser>(`/api/admin/users/${encodeURIComponent(userId)}/role`, {
      method: "PATCH",
      body: JSON.stringify({ role }),
    });
  },
};

/**
 * ใช้ Mock Service เป็นค่าเริ่มต้นจนกว่าจะเปิดใช้ Backend Admin APIs จริงผ่าน NEXT_PUBLIC_ADMIN_API_READY=true
 */
export const adminService: AdminApiService =
  process.env.NEXT_PUBLIC_ADMIN_API_READY === "true" ? liveAdminService : mockAdminService;

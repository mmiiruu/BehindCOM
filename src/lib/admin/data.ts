"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useSyncExternalStore } from "react";
import { EMPTY, expire, load, read, subscribe, update } from "./cache";
import { adminService } from "./service";
import type { AdminSession, AdminUser, ApplicantQuery, ApplicantRecord, AuditEntry, CampSettings } from "./types";

const FRESH = 15_000;

const loadApplicants = () => adminService.listApplicants().then((r) => r.items);
const loadHistory = (id: string) => adminService.getHistory(id);

function useData<T>(key: string, loader: () => Promise<T>, maxAge = FRESH) {
  const entry = useSyncExternalStore(subscribe, () => read<T>(key), () => EMPTY);
  useEffect(() => void load(key, loader, maxAge), [key, loader, maxAge]);
  const reload = useCallback(() => load(key, loader), [key, loader]);
  return { ...entry, reload };
}

const loadSession = () => adminService.getSession();
const loadSettings = () => adminService.getSettings();
const loadUsers = () => adminService.listUsers();
const loadDeleted = () => adminService.listDeleted();

export const useSession = () => useData<AdminSession>("session", loadSession, 300_000);
export const useApplicants = () => useData<ApplicantRecord[]>("applicants", loadApplicants);
export const useSettings = () => useData<CampSettings>("settings", loadSettings);
export const useUsers = () => useData<AdminUser[]>("users", loadUsers);
export const useDeleted = () => useData<ApplicantRecord[]>("deleted", loadDeleted);

export function useApplicant(id: string) {
  const loader = useCallback(() => adminService.getApplicant(id), [id]);
  return useData<ApplicantRecord | null>(`applicant:${id}`, loader);
}
export function useHistory(id: string) {
  const loader = useCallback(() => loadHistory(id), [id]);
  return useData<AuditEntry[]>(`history:${id}`, loader);
}

export function refreshApplicants() {
  expire("applicants");
  return load("applicants", loadApplicants);
}

/** หลังบันทึกใบใดใบหนึ่ง ให้ทุกหน้าเห็นค่าใหม่ทันที */
export function savedApplicant(next: ApplicantRecord) {
  const merge = (old?: ApplicantRecord) => ({ ...next, duplicates: next.duplicates ?? old?.duplicates });
  update<ApplicantRecord | null>(`applicant:${next.id}`, (old) => merge(old ?? undefined));
  update<ApplicantRecord[]>("applicants", (all) => all?.map((a) => (a.id === next.id ? merge(a) : a)));
  // ลำดับสำรองของคนอื่นอาจเลื่อนตาม
  expire("applicants");
  expire(`history:${next.id}`);
  void load(`history:${next.id}`, () => loadHistory(next.id));
}

export function removedApplicant(id: string) {
  update<ApplicantRecord[]>("applicants", (all) => all?.filter((a) => a.id !== id));
  expire("applicants");
  expire("deleted");
}

/* ตัวกรองอยู่ในที่อยู่เว็บ ยกเว้นคำค้น เพราะอาจเป็นชื่อหรืออีเมลของน้อง */
export type Filters = Required<Pick<ApplicantQuery, "status" | "grade" | "province" | "confirmation" | "duplicatesOnly" | "sort">>;

export function useFilters() {
  const params = useSearchParams();
  const get = (key: string, fallback: string) => params.get(key) ?? fallback;
  const filters = {
    status: get("status", "all"),
    grade: get("grade", "all"),
    province: get("province", "all"),
    confirmation: get("confirmation", "all"),
    duplicatesOnly: params.get("duplicates") === "1",
    sort: get("sort", "newest"),
  } as Filters;
  const search = useSyncExternalStore(subscribe, () => read<string>("search").data ?? "", () => "");
  const change = (patch: Record<string, string>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (!v || v === "all" || (k === "sort" && v === "newest")) next.delete(k);
      else next.set(k, v);
    }
    history.replaceState(null, "", next.size ? `?${next}` : location.pathname);
  };
  const setSearch = (text: string) => update<string>("search", () => text);
  return { filters, search, change, setSearch, query: params.size ? `?${params}` : "" };
}

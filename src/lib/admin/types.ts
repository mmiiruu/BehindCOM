export type UserRole = "applicant" | "reader" | "selector" | "admin";

export type ApplicationStatus = "pending" | "reviewing" | "accepted" | "waitlist" | "rejected";

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  lastLoginAt: string;
  createdAt: string;
};

export type Confirmation = "" | "confirmed" | "declined";

export type Duplicate = { id: string; reasons: string[] };

export type AuditEntry = { at: string; actor: string; role: string; action: string; detail: string };

export type CampSettings = {
  open: boolean;
  closeAt: string;
  announce: boolean;
  confirmBy: string;
};

export type ApplicantRecord = {
  id: string;
  email: string;
  googleName: string;
  submittedAt: string;
  updatedAt: string;
  status: ApplicationStatus;
  score: number | null;
  reviewerNotes: string;
  /** ค่าคำตอบทั้งหมดตาม field id ใน src/form.ts */
  values: Record<string, string>;
  /** ลิงก์รูปถ่ายหน้าตรงจาก Google Drive (ถ้ามี) */
  photoUrl?: string;
  consents: Record<string, boolean>;
  waitlistRank?: number | null;
  confirmation?: Confirmation;
  confirmationAt?: string;
  confirmBy?: string;
  duplicates?: Duplicate[];
  deletedAt?: string;
  deletedBy?: string;
};

export type ApplicantSort = "newest" | "oldest" | "score_desc" | "score_asc" | "id_asc" | "rank_asc";

export type ApplicantQuery = {
  search?: string;
  status?: ApplicationStatus | "all";
  grade?: string;
  province?: string;
  duplicatesOnly?: boolean;
  sort?: ApplicantSort;
};

export type DashboardStats = {
  totalApplicants: number;
  byStatus: Record<ApplicationStatus, number>;
  byGrade: { label: string; count: number }[];
  byTrack: { label: string; count: number }[];
  averageScore: number | null;
  scoredCount: number;
  recentApplicants: ApplicantRecord[];
};

export type AdminSession = {
  user: {
    email: string;
    name: string;
    role: UserRole;
  } | null;
  isMock: boolean;
};

/**
 * สัญญาการเชื่อมต่อ API สำหรับระบบหลังบ้าน (Admin)
 * ฝั่ง Frontend เรียกผ่าน interface นี้เพื่อให้สลับระหว่าง Mock และ Live API ได้ทันที
 */
export interface AdminApiService {
  readonly isMock: boolean;
  getSession(): Promise<AdminSession>;
  getDashboardStats(): Promise<DashboardStats>;
  listApplicants(query?: ApplicantQuery): Promise<{ items: ApplicantRecord[]; total: number }>;
  getApplicant(id: string): Promise<ApplicantRecord | null>;
  updateApplicantReview(id: string, patch: { score?: number | null; reviewerNotes?: string }): Promise<ApplicantRecord>;
  updateApplicantStatus(id: string, status: ApplicationStatus, waitlistRank?: number): Promise<ApplicantRecord>;
  updateApplicantValues(id: string, values: Record<string, string>): Promise<ApplicantRecord>;
  deleteApplicant(id: string): Promise<void>;
  listDeleted(): Promise<ApplicantRecord[]>;
  getHistory(id: string): Promise<AuditEntry[]>;
  promoteWaitlist(confirmBy: string): Promise<ApplicantRecord>;
  getSettings(): Promise<CampSettings>;
  updateSettings(patch: Partial<CampSettings>): Promise<CampSettings>;
  listUsers(): Promise<AdminUser[]>;
  updateUserRole(userId: string, role: UserRole): Promise<AdminUser>;
}

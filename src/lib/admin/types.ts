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
};

export type ApplicantSort = "newest" | "oldest" | "score_desc" | "score_asc" | "id_asc";

export type ApplicantQuery = {
  search?: string;
  status?: ApplicationStatus | "all";
  grade?: string;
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
  updateApplicantStatus(id: string, status: ApplicationStatus): Promise<ApplicantRecord>;
  updateApplicantValues(id: string, values: Record<string, string>): Promise<ApplicantRecord>;
  deleteApplicant(id: string): Promise<void>;
  listUsers(): Promise<AdminUser[]>;
  updateUserRole(userId: string, role: UserRole): Promise<AdminUser>;
}

export type ApplyResult =
  | { status: "pending" }
  | { status: "rejected" }
  | { status: "waitlist"; waitlistRank: number | null }
  | { status: "accepted"; answer: "" | "confirmed" | "declined" | "expired"; answerAt: string; confirmBy: string; canAnswer: boolean };

export type ApplyRules = {
  open: boolean;
  closeAt: string;
  canEdit: boolean;
  result: ApplyResult | null;
};

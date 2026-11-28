/** Shared types and constants, safe to import from client components. */

export type Severity = "high" | "medium" | "low";

export type OutlierKind =
  | "dropout_risk"
  | "decline"
  | "stopped_coming"
  | "fees_due"
  | "shows_up_struggling"
  | "smart_but_skipping"
  | "topic_gap"
  | "suspicious_note"
  | "class_topic_weak"
  | "data_error"
  | "siblings";

export type Outlier = {
  id: string;
  kind: OutlierKind;
  severity: Severity;
  title: string;
  metric: string;
  detail?: string;
  studentId?: number;
  studentName?: string;
  classId?: number | null;
  series?: number[];
  labels?: string[];
};

export type StudentFlags = {
  avgPct: number | null;
  attendancePct: number | null;
  declinePts: number;
  declineClassId: number | null;
  stoppedComing: boolean;
  feesDue: number;
  siblingIds: number[];
  suspiciousNote: boolean;
};

export const lkr = (n: number) => `LKR ${Math.round(n).toLocaleString("en-LK")}`;

export const pctText = (n: number | null | undefined) => (n == null || Number.isNaN(n) ? "—" : `${Math.round(n)}%`);

export function gradeOf(p: number | null | undefined) {
  if (p == null) return "—";
  if (p >= 75) return "A";
  if (p >= 65) return "B";
  if (p >= 55) return "C";
  if (p >= 40) return "S";
  return "F";
}

"use client";

import { defineToolkit } from "@assistant-ui/react";
import { MousePointerClick, Navigation } from "lucide-react";
import { z } from "zod";
import { GenLoading } from "@/components/gen/bits";
import {
  ChartCard,
  ClassCard,
  ClassPlanCard,
  OutlierCards,
  PhoneMessage,
  StudentCard,
  StudentListCard,
  type ChartArgs,
  type ClassOverviewData,
  type ClassPlanArgs,
  type ParentMessageArgs,
  type ParentMessageResult,
  type StudentOverviewData,
  type StudentRowData,
} from "@/components/gen/cards";
import { useCopilot } from "@/lib/copilot-store";
import type { Outlier } from "@/lib/types";

/* eslint-disable @typescript-eslint/no-explicit-any */

const isDone = (p: { status: { type: string } }) => p.status.type === "complete" || p.status.type === "incomplete";
const errorOf = (r: unknown) => (r && typeof r === "object" && "error" in r ? String((r as { error: unknown }).error) : null);

function ActionChip({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="my-1.5 inline-flex items-center gap-1.5 border-2 border-border bg-accent px-2 py-1 text-[11px] font-bold shadow-[var(--shadow-2xs)]">
      {icon}
      {children}
    </div>
  );
}

/**
 * Generative UI: every tool call is rendered as a real component.
 * Backend tools run on the server (app/api/chat/route.ts); frontend tools run here, in the browser,
 * and drive the app itself.
 */
export const toolkit = defineToolkit({
  // ── Backend tools: render their results ──
  searchStudents: {
    type: "backend",
    display: "standalone",
    render: (p: any) => {
      if (!isDone(p)) return <GenLoading label="Searching students…" />;
      if (errorOf(p.result)) return null;
      return <StudentListCard result={p.result as { filter: string; total: number; rows: StudentRowData[] }} />;
    },
  },
  studentOverview: {
    type: "backend",
    display: "standalone",
    render: (p: any) => {
      if (!isDone(p)) return <GenLoading label="Opening student record…" />;
      if (errorOf(p.result)) return null;
      return <StudentCard s={p.result as StudentOverviewData} />;
    },
  },
  classOverview: {
    type: "backend",
    display: "standalone",
    render: (p: any) => {
      if (!isDone(p)) return <GenLoading label="Analysing class…" />;
      if (errorOf(p.result)) return null;
      return <ClassCard c={p.result as ClassOverviewData} />;
    },
  },
  outliers: {
    type: "backend",
    display: "standalone",
    render: (p: any) => {
      if (!isDone(p)) return <GenLoading label="Scanning for anomalies…" />;
      const r = p.result as { total: number; outliers: Outlier[] };
      if (!r?.outliers?.length) return null;
      return <OutlierCards list={r.outliers} total={r.total} compact />;
    },
  },
  feeSummary: {
    type: "backend",
    render: (p: any) => {
      if (!isDone(p)) return <GenLoading label="Checking fees…" />;
      const r = p.result as { byMonth: { month: string; collected: number; outstanding: number }[] };
      return (
        <ChartCard
          a={{
            title: "Fee collection (LKR)",
            kind: "bar",
            seriesName: "Collected",
            series2Name: "Outstanding",
            data: r.byMonth.map((m) => ({ label: m.month, value: m.collected, value2: m.outstanding })),
          }}
        />
      );
    },
  },
  listClasses: { type: "backend" },
  renderChart: {
    type: "backend",
    display: "standalone",
    render: (p: any) => <ChartCard a={p.args as ChartArgs} />,
  },
  draftParentMessage: {
    type: "backend",
    display: "standalone",
    render: (p: any) => (
      <PhoneMessage args={p.args as ParentMessageArgs} result={p.result as ParentMessageResult | undefined} streaming={!isDone(p)} />
    ),
  },
  presentClassPlan: {
    type: "backend",
    display: "standalone",
    render: (p: any) => <ClassPlanCard a={p.args as ClassPlanArgs} />,
  },

  // ── Frontend tools: the AI drives the app ──
  navigate: {
    type: "frontend",
    description:
      "Open a page in the app. Paths: / (dashboard), /students, /students/{id}, /classes/{id}, /reports, /scan, /quiz.",
    parameters: z.object({ path: z.string() }),
    execute: async ({ path }: { path: string }) => {
      useCopilot.getState().navigate(path);
      return { ok: true, opened: path };
    },
    render: (p: any) => (
      <ActionChip icon={<Navigation className="size-3" />}>Opened {p.args?.path ?? "…"}</ActionChip>
    ),
  },
  showStudents: {
    type: "frontend",
    description:
      "Open the Students page filtered for the user (filter: all | declining | stopped_coming | fees_due | at_risk | top), optionally with a name search.",
    parameters: z.object({
      filter: z.enum(["all", "declining", "stopped_coming", "fees_due", "at_risk", "top"]),
      query: z.string().nullable(),
    }),
    execute: async ({ filter, query }: { filter: string; query: string | null }) => {
      const q = new URLSearchParams({ filter });
      if (query) q.set("q", query);
      useCopilot.getState().navigate(`/students?${q}`);
      return { ok: true };
    },
    render: (p: any) => (
      <ActionChip icon={<Navigation className="size-3" />}>Filtered students: {String(p.args?.filter ?? "…").replace("_", " ")}</ActionChip>
    ),
  },
  highlightStudents: {
    type: "frontend",
    description: "Highlight specific students (by id) in the table on the current page so the user can see them.",
    parameters: z.object({ studentIds: z.array(z.number().int()) }),
    execute: async ({ studentIds }: { studentIds: number[] }) => {
      useCopilot.getState().highlight(studentIds);
      return { ok: true, highlighted: studentIds.length };
    },
    render: (p: any) => (
      <ActionChip icon={<MousePointerClick className="size-3" />}>Highlighted {p.args?.studentIds?.length ?? 0} students</ActionChip>
    ),
  },
} as any);

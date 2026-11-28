"use client";

import { Sparkles, Trophy } from "lucide-react";
import Link from "next/link";
import { Bar, BarChart, CartesianGrid, Cell, LabelList, Line, LineChart, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { askCopilot } from "@/lib/copilot-store";

export function TopicBars({ data, weakest }: { data: { topic: string; avgPct: number }[]; weakest: string | null }) {
  const config = { avgPct: { label: "Class average %", color: "var(--chart-1)" } } satisfies ChartConfig;
  return (
    <ChartContainer config={config} className="aspect-auto h-64 w-full">
      <BarChart data={data} layout="vertical" margin={{ left: 8, right: 36 }}>
        <CartesianGrid horizontal={false} strokeDasharray="3 3" />
        <XAxis type="number" domain={[0, 100]} hide />
        <YAxis type="category" dataKey="topic" width={120} tickLine={false} axisLine={false} tick={{ fontSize: 11, fontWeight: 600 }} />
        <ChartTooltip content={<ChartTooltipContent />} />
        <Bar isAnimationActive={false} dataKey="avgPct" stroke="var(--border)" strokeWidth={2} barSize={18}>
          {data.map((d) => <Cell key={d.topic} fill={d.topic === weakest ? "var(--secondary)" : "var(--chart-1)"} />)}
          <LabelList dataKey="avgPct" position="right" formatter={(v: unknown) => `${Math.round(Number(v))}%`} className="fill-foreground font-mono text-[11px] font-bold" />
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}

export function TestTrend({ data }: { data: { label: string; title: string; avg: number }[] }) {
  const config = { avg: { label: "Class average %", color: "var(--chart-3)" } } satisfies ChartConfig;
  return (
    <ChartContainer config={config} className="aspect-auto h-48 w-full">
      <LineChart data={data} margin={{ left: -20, right: 12, top: 10 }}>
        <CartesianGrid vertical={false} strokeDasharray="3 3" />
        <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 10 }} />
        <YAxis domain={[0, 100]} tickLine={false} axisLine={false} tick={{ fontSize: 10 }} />
        <ChartTooltip content={<ChartTooltipContent labelFormatter={(_, p) => (p?.[0]?.payload as { title?: string })?.title ?? ""} />} />
        <Line isAnimationActive={false} dataKey="avg" stroke="var(--color-avg)" strokeWidth={3} dot={{ r: 4, strokeWidth: 2, fill: "var(--background)" }} />
      </LineChart>
    </ChartContainer>
  );
}

export function ClassActions({ classId, name, weakest }: { classId: number; name: string; weakest: string | null }) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button onClick={() => askCopilot(`Prep me for my next ${name} class.`)}>
        <Sparkles /> Prep my next class
      </Button>
      <Button variant="secondary" asChild>
        <Link href={`/quiz?class=${classId}`}>
          <Trophy /> Live quiz{weakest ? ` on ${weakest}` : ""}
        </Link>
      </Button>
    </div>
  );
}

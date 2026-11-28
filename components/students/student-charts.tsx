"use client";

import { CartesianGrid, Line, LineChart, ReferenceLine, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";

export function MarksLine({ data }: { data: { label: string; topic: string; pct: number | null; classAvg: number | null }[] }) {
  const config = {
    pct: { label: "Mark %", color: "var(--chart-1)" },
    classAvg: { label: "Class avg %", color: "var(--muted-foreground)" },
  } satisfies ChartConfig;
  return (
    <ChartContainer config={config} className="aspect-auto h-48 w-full">
      <LineChart data={data} margin={{ left: -20, right: 12, top: 10 }}>
        <CartesianGrid vertical={false} strokeDasharray="3 3" />
        <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 10 }} />
        <YAxis domain={[0, 100]} tickLine={false} axisLine={false} tick={{ fontSize: 10 }} />
        <ReferenceLine y={40} stroke="var(--secondary)" strokeDasharray="4 4" label={{ value: "S/F line", fontSize: 9, fill: "var(--secondary)", position: "insideBottomRight" }} />
        <ChartTooltip content={<ChartTooltipContent labelFormatter={(_, p) => (p?.[0]?.payload as { topic?: string })?.topic ?? ""} />} />
        <Line isAnimationActive={false} dataKey="classAvg" stroke="var(--color-classAvg)" strokeDasharray="5 4" strokeWidth={2} dot={false} />
        <Line isAnimationActive={false} dataKey="pct" stroke="var(--color-pct)" strokeWidth={3} dot={{ r: 4, strokeWidth: 2, fill: "var(--background)" }} activeDot={{ r: 6 }} connectNulls />
      </LineChart>
    </ChartContainer>
  );
}

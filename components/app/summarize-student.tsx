"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { callAi } from "@/lib/dev-usage";

/** The example AI feature: one button, one call, plain text back. */
export function SummarizeStudent({ id }: { id: number }) {
  const [summary, setSummary] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function summarize() {
    setLoading(true);
    try {
      const { text } = await callAi<{ text: string }>("/api/ai/summarize", { id });
      setSummary(text);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "AI request failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">AI summary</CardTitle>
        <CardDescription>Reads this one student only.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <Button onClick={summarize} disabled={loading} className="w-full">
          <Sparkles /> {loading ? "Thinking… (no streaming yet 😴)" : "Summarize student"}
        </Button>
        {summary && <div className="whitespace-pre-wrap text-sm">{summary}</div>}
      </CardContent>
    </Card>
  );
}

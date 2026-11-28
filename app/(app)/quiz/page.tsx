import { QuizSetup } from "@/components/quiz/quiz-setup";
import { facts } from "@/lib/copilot-data";

export default async function QuizPage({ searchParams }: PageProps<"/quiz">) {
  const { class: c } = (await searchParams) as { class?: string };
  const f = await facts();
  const classes = f.classSummary.map((cl) => {
    const w = f.topicStats.filter((t) => t.classId === cl.id).sort((a, b) => a.avgPct - b.avgPct)[0];
    return { id: cl.id, name: cl.name, weakest: w?.topic ?? null, weakestPct: w?.avgPct ?? null };
  });
  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div>
        <h2 className="text-3xl font-black tracking-tight">Live quiz</h2>
        <p className="text-muted-foreground">AI writes a quiz on the topic your class is weakest at. The room plays on their phones.</p>
      </div>
      <QuizSetup classes={classes} initialClass={Number(c) || 1} />
    </div>
  );
}

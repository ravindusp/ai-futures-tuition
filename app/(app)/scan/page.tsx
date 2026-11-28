import { Scanner } from "@/components/scan/scanner";
import { facts } from "@/lib/copilot-data";

export default async function ScanPage() {
  const f = await facts();
  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div>
        <h2 className="text-3xl font-black tracking-tight">Scan a register</h2>
        <p className="text-muted-foreground">Vision AI turns a photo of a handwritten sheet into clean data, matched to your students.</p>
      </div>
      <Scanner classes={f.classSummary.map((c) => ({ id: c.id, name: c.name }))} />
    </div>
  );
}

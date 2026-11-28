import { SetupNeeded } from "@/components/app/setup-needed";
import { CopilotProvider } from "@/components/copilot/copilot-provider";
import { DevPanel } from "@/components/dev-panel";
import { AppSidebar } from "@/components/shell/app-sidebar";
import { SiteHeader } from "@/components/shell/site-header";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { facts } from "@/lib/copilot-data";

/** The teacher's app: sidebar, header, copilot and dev panel. */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const hasDb = Boolean(process.env.DATABASE_URL);
  const f = hasDb ? await facts() : null;
  const classes = f ? f.classSummary.map((c) => ({ id: c.id, name: c.name, day: c.day })) : [];
  const students = f ? [...f.studentById.values()].map((s) => ({ id: s.id, name: s.name })).sort((a, b) => a.name.localeCompare(b.name)) : [];

  return (
    <CopilotProvider>
      <SidebarProvider>
        <AppSidebar classes={classes} atRisk={f?.kpis.atRisk ?? 0} />
        <SidebarInset className="bg-dots print:bg-none">
          <div className="print:hidden"><SiteHeader students={students} /></div>
          <main className="min-w-0 flex-1 px-4 py-6 pb-28 md:px-8">{hasDb ? children : <SetupNeeded />}</main>
        </SidebarInset>
      </SidebarProvider>
      <DevPanel />
    </CopilotProvider>
  );
}

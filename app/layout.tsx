import type { Metadata } from "next";
import { Lora, Montserrat, Space_Mono } from "next/font/google";
import { SetupNeeded } from "@/components/app/setup-needed";
import { CopilotProvider } from "@/components/copilot/copilot-provider";
import { DevPanel } from "@/components/dev-panel";
import { AppSidebar } from "@/components/shell/app-sidebar";
import { Providers } from "@/components/shell/providers";
import { SiteHeader } from "@/components/shell/site-header";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { Toaster } from "@/components/ui/sonner";
import { facts } from "@/lib/copilot-data";
import "./globals.css";

// Always render with fresh data from the database.
export const dynamic = "force-dynamic";

const montserrat = Montserrat({ variable: "--font-montserrat", subsets: ["latin"] });
const spaceMono = Space_Mono({ variable: "--font-space-mono", subsets: ["latin"], weight: ["400", "700"] });
const lora = Lora({ variable: "--font-lora", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Tuition.ai · Sir's classes",
  description: "An AI-native tuition class manager.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const hasDb = Boolean(process.env.DATABASE_URL);
  const f = hasDb ? await facts() : null;
  const classes = f ? f.classSummary.map((c) => ({ id: c.id, name: c.name, day: c.day })) : [];
  const students = f ? [...f.studentById.values()].map((s) => ({ id: s.id, name: s.name })).sort((a, b) => a.name.localeCompare(b.name)) : [];

  return (
    <html lang="en" suppressHydrationWarning className={`${montserrat.variable} ${spaceMono.variable} ${lora.variable} h-full antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `try{if(localStorage.getItem("theme")==="dark")document.documentElement.classList.add("dark")}catch(e){}` }} />
      </head>
      <body className="min-h-full bg-background font-sans">
        <Providers>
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
          <Toaster position="top-center" />
        </Providers>
      </body>
    </html>
  );
}

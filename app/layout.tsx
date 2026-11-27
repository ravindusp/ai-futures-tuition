import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import { SetupNeeded } from "@/components/app/setup-needed";
import { DevPanel } from "@/components/dev-panel";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { site } from "@/lib/site";
import "./globals.css";

// Always render with fresh data from the database.
export const dynamic = "force-dynamic";

const geistSans = Geist({ variable: "--font-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: site.name,
  description: site.tagline,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const Icon = site.icon;
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full bg-muted/40 font-sans">
        <TooltipProvider>
          <div className="flex min-h-screen flex-col md:flex-row">
            <aside className="border-b bg-background md:w-56 md:shrink-0 md:border-b-0 md:border-r">
              <div className="flex items-center gap-2 px-4 py-4">
                <Icon className="size-5" />
                <div>
                  <div className="font-semibold leading-tight">{site.name}</div>
                  <div className="text-xs text-muted-foreground">{site.tagline}</div>
                </div>
              </div>
              <nav className="flex gap-1 overflow-x-auto px-2 pb-2 md:flex-col md:pb-4">
                {site.nav.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="rounded-md px-3 py-2 text-sm hover:bg-muted whitespace-nowrap"
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
            </aside>
            <main className="min-w-0 flex-1 px-4 py-6 pb-40 md:px-8">
              {process.env.DATABASE_URL ? children : <SetupNeeded />}
            </main>
          </div>
          <DevPanel />
          <Toaster />
        </TooltipProvider>
      </body>
    </html>
  );
}

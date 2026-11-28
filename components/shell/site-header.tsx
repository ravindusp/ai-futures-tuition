"use client";

import { Moon, Search, Sparkles, Sun } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { useCopilot } from "@/lib/copilot-store";
import { CommandMenu } from "./command-menu";

const TITLES: [RegExp, string][] = [
  [/^\/$/, "Dashboard"],
  [/^\/students\/\d+/, "Student"],
  [/^\/students/, "Students"],
  [/^\/classes/, "Class"],
  [/^\/reports/, "AI Reports"],
  [/^\/scan/, "Scan a register"],
  [/^\/quiz/, "Live quiz"],
];

export function SiteHeader({ students }: { students: { id: number; name: string }[] }) {
  const path = usePathname();
  const title = TITLES.find(([r]) => r.test(path))?.[1] ?? "";
  const [cmdOpen, setCmdOpen] = useState(false);
  const setOpen = useCopilot((s) => s.setOpen);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setCmdOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-3 border-b-2 border-border bg-background/90 px-4 backdrop-blur">
      <SidebarTrigger className="-ml-1 border-2 border-border" />
      <h1 className="text-sm font-black uppercase tracking-widest">{title}</h1>
      <div className="ml-auto flex items-center gap-2">
        <button
          onClick={() => setCmdOpen(true)}
          className="hidden h-8 w-64 items-center gap-2 border-2 border-border bg-background px-2 text-left text-sm text-muted-foreground shadow-[var(--shadow-2xs)] md:flex"
        >
          <Search className="size-4" />
          <span className="flex-1">Search or ask AI…</span>
          <kbd className="border border-border px-1 font-mono text-[10px]">⌘K</kbd>
        </button>
        <Button variant="outline" size="icon" className="md:hidden" onClick={() => setCmdOpen(true)}>
          <Search />
        </Button>
        <Button size="sm" variant="secondary" onClick={() => setOpen(true)} className="font-bold">
          <Sparkles /> <span className="hidden sm:inline">Copilot</span>
        </Button>
        <ThemeToggle />
      </div>
      <CommandMenu open={cmdOpen} onOpenChange={setCmdOpen} students={students} />
    </header>
  );
}

function ThemeToggle() {
  const toggle = () => {
    const dark = document.documentElement.classList.toggle("dark");
    localStorage.setItem("theme", dark ? "dark" : "light");
  };
  return (
    <Button variant="outline" size="icon" onClick={toggle} aria-label="Toggle theme">
      <Sun className="hidden dark:block" />
      <Moon className="dark:hidden" />
    </Button>
  );
}

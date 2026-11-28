"use client";

import { BookOpen, FileBarChart2, LayoutDashboard, ScanLine, Sparkles, Trophy, User, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator } from "@/components/ui/command";
import { askCopilot } from "@/lib/copilot-store";

const PAGES = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/students", label: "Students", icon: Users },
  { href: "/reports", label: "AI Reports", icon: FileBarChart2 },
  { href: "/scan", label: "Scan a register", icon: ScanLine },
  { href: "/quiz", label: "Live quiz", icon: Trophy },
  { href: "/classes/1", label: "A/L Combined Maths", icon: BookOpen },
  { href: "/classes/2", label: "A/L Physics", icon: BookOpen },
  { href: "/classes/3", label: "A/L Chemistry", icon: BookOpen },
  { href: "/classes/4", label: "O/L Maths", icon: BookOpen },
  { href: "/classes/5", label: "O/L English", icon: BookOpen },
];

export function CommandMenu({ open, onOpenChange, students }: { open: boolean; onOpenChange: (o: boolean) => void; students: { id: number; name: string }[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const go = (href: string) => {
    onOpenChange(false);
    router.push(href);
  };
  const ask = (text: string) => {
    onOpenChange(false);
    askCopilot(text);
  };

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange} className="border-2 border-border shadow-[8px_8px_0_0_var(--shadow-color)]">
      <CommandInput placeholder="Type a page, a student, or ask anything…" value={q} onValueChange={setQ} />
      <CommandList>
        <CommandEmpty>Press enter on “Ask AI” above.</CommandEmpty>
        {q.trim().length > 2 && (
          <CommandGroup heading="AI">
            <CommandItem value={`ask ${q}`} onSelect={() => ask(q)} className="font-semibold">
              <Sparkles className="text-primary" /> Ask AI: <span className="ai-shimmer">{q}</span>
            </CommandItem>
          </CommandGroup>
        )}
        <CommandGroup heading="Pages">
          {PAGES.map((p) => (
            <CommandItem key={p.href} value={p.label} onSelect={() => go(p.href)}>
              <p.icon /> {p.label}
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading="Students">
          {students.map((s) => (
            <CommandItem key={s.id} value={`${s.name} #${s.id}`} onSelect={() => go(`/students/${s.id}`)}>
              <User /> {s.name}
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}

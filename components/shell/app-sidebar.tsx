"use client";

import { BookOpen, ChevronRight, FileBarChart2, GraduationCap, LayoutDashboard, ScanLine, Sparkles, Trophy, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
} from "@/components/ui/sidebar";
import { useCopilot } from "@/lib/copilot-store";

type NavClass = { id: number; name: string; day: string };

export function AppSidebar({ classes, atRisk }: { classes: NavClass[]; atRisk: number }) {
  const path = usePathname();
  const is = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  const setOpen = useCopilot((s) => s.setOpen);

  return (
    <Sidebar collapsible="icon" className="border-r-2 border-border">
      <SidebarHeader className="border-b-2 border-sidebar-border">
        <Link href="/" className="flex items-center gap-2 px-1 py-1.5">
          <div className="grid size-9 shrink-0 place-items-center border-2 border-sidebar-border bg-sidebar-primary text-sidebar-primary-foreground shadow-[3px_3px_0_0_var(--sidebar-border)]">
            <GraduationCap className="size-5" />
          </div>
          <div className="min-w-0 leading-tight group-data-[collapsible=icon]:hidden">
            <div className="truncate text-base font-black tracking-tight">Tuition<span className="text-sidebar-primary">.ai</span></div>
            <div className="truncate text-[11px] opacity-70">Sir&apos;s classes · Nugegoda</div>
          </div>
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="text-sidebar-foreground/60 font-bold uppercase tracking-widest">Manage</SidebarGroupLabel>
          <SidebarMenu>
            <Item href="/" icon={<LayoutDashboard />} label="Dashboard" active={is("/")} />
            <Item href="/students" icon={<Users />} label="Students" active={is("/students")} badge={atRisk ? `${atRisk}` : undefined} />
            <Collapsible asChild defaultOpen={path.startsWith("/classes")} className="group/collapsible">
              <SidebarMenuItem>
                <CollapsibleTrigger asChild>
                  <SidebarMenuButton tooltip="Classes" isActive={is("/classes")} className="font-semibold">
                    <BookOpen />
                    <span>Classes</span>
                    <ChevronRight className="ml-auto transition-transform group-data-[state=open]/collapsible:rotate-90" />
                  </SidebarMenuButton>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <SidebarMenuSub>
                    {classes.map((c) => (
                      <SidebarMenuSubItem key={c.id}>
                        <SidebarMenuSubButton asChild isActive={path === `/classes/${c.id}`}>
                          <Link href={`/classes/${c.id}`}>
                            <span className="truncate">{c.name.replace(/ 20\d\d$/, "")}</span>
                          </Link>
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                    ))}
                  </SidebarMenuSub>
                </CollapsibleContent>
              </SidebarMenuItem>
            </Collapsible>
          </SidebarMenu>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel className="text-sidebar-foreground/60 font-bold uppercase tracking-widest">AI tools</SidebarGroupLabel>
          <SidebarMenu>
            <Item href="/reports" icon={<FileBarChart2 />} label="Reports" active={is("/reports")} badge="AI" />
            <Item href="/scan" icon={<ScanLine />} label="Scan a register" active={is("/scan")} badge="📷" />
            <Item href="/quiz" icon={<Trophy />} label="Live quiz" active={is("/quiz")} badge="LIVE" />
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t-2 border-sidebar-border">
        <button
          onClick={() => setOpen(true)}
          className="flex w-full items-center gap-2 border-2 border-sidebar-border bg-sidebar-primary p-2 text-left text-sidebar-primary-foreground shadow-[3px_3px_0_0_var(--sidebar-border)] transition-transform hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none group-data-[collapsible=icon]:p-1"
        >
          <Sparkles className="size-4 shrink-0" />
          <div className="min-w-0 leading-tight group-data-[collapsible=icon]:hidden">
            <div className="text-xs font-black uppercase">Ask Sir&apos;s AI</div>
            <div className="text-[10px] opacity-80">⌘J · knows all your data</div>
          </div>
        </button>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}

function Item({ href, icon, label, active, badge }: { href: string; icon: React.ReactNode; label: string; active: boolean; badge?: string }) {
  return (
    <SidebarMenuItem>
      <SidebarMenuButton asChild tooltip={label} isActive={active} className="font-semibold data-[active=true]:bg-sidebar-primary data-[active=true]:text-sidebar-primary-foreground data-[active=true]:font-bold">
        <Link href={href}>
          {icon}
          <span>{label}</span>
        </Link>
      </SidebarMenuButton>
      {badge && <SidebarMenuBadge className="border border-sidebar-border bg-sidebar-accent text-[10px] font-black text-sidebar-accent-foreground">{badge}</SidebarMenuBadge>}
    </SidebarMenuItem>
  );
}

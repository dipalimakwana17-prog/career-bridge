import { Link, Outlet, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bell, Bookmark, Briefcase, Building2, CalendarClock, FileText, LayoutDashboard, LogOut, Menu, PlusCircle, Search, Settings, User as UserIcon, Users, X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useAuth } from "@/hooks/use-auth";
import { notificationService } from "@/lib/api/services";
import type { Role } from "@/lib/api/types";
import { ago } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Logo } from "./SiteHeader";

type NavItem = { to: string; label: string; icon: typeof Bell };
const NAV: Record<Role, NavItem[]> = {
  candidate: [
    { to: "/candidate", label: "Overview", icon: LayoutDashboard },
    { to: "/jobs", label: "Find jobs", icon: Search },
    { to: "/candidate/applications", label: "Applications", icon: FileText },
    { to: "/candidate/interviews", label: "Interviews", icon: CalendarClock },
    { to: "/candidate/saved", label: "Saved jobs", icon: Bookmark },
    { to: "/candidate/profile", label: "Profile", icon: UserIcon },
    { to: "/candidate/settings", label: "Settings", icon: Settings },
  ],
  recruiter: [
    { to: "/recruiter", label: "Overview", icon: LayoutDashboard },
    { to: "/recruiter/jobs", label: "Job postings", icon: Briefcase },
    { to: "/recruiter/post-job", label: "Post a job", icon: PlusCircle },
    { to: "/recruiter/applicants", label: "Applicants", icon: Users },
    { to: "/recruiter/company", label: "Company", icon: Building2 },
    { to: "/recruiter/settings", label: "Settings", icon: Settings },
  ],
  admin: [
    { to: "/admin", label: "Overview", icon: LayoutDashboard },
  ],
};

function Notifications() {
  const qc = useQueryClient();
  const { data = [] } = useQuery({ queryKey: ["notifications"], queryFn: notificationService.list });
  const unread = data.filter((n) => !n.read).length;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label="Notifications">
          <Bell />
          {unread > 0 && <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-accent" />}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between border-b p-3">
          <p className="font-semibold">Notifications</p>
          <Button variant="link" size="sm" className="h-auto p-0" onClick={async () => { await notificationService.readAll(); qc.invalidateQueries({ queryKey: ["notifications"] }); }}>
            Mark all read
          </Button>
        </div>
        <div className="max-h-80 overflow-auto">
          {data.map((n) => (
            <div key={n.id} className={cn("border-b p-3 last:border-0", !n.read && "bg-secondary/60")}>
              <p className="text-sm font-semibold">{n.title}</p>
              <p className="text-sm text-muted-foreground">{n.body}</p>
              <p className="mt-1 text-xs text-muted-foreground">{ago(n.createdAt)}</p>
            </div>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function DashboardShell({ role }: { role: Role }) {
  const { user, ready, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (ready && (!user || user.role !== role)) navigate({ to: "/login", replace: true });
  }, [ready, user, role, navigate]);

  if (!ready || !user || user.role !== role) {
    return <div className="grid min-h-screen place-items-center text-muted-foreground">Loading…</div>;
  }

  const nav = (
    <nav className="flex flex-col gap-1">
      {NAV[role].map((item) => (
        <Link
          key={item.to}
          to={item.to as "/"}
          onClick={() => setOpen(false)}
          activeOptions={{ exact: item.to.split("/").length <= 2 }}
          className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          activeProps={{ className: "bg-sidebar-accent text-sidebar-primary" }}
        >
          <item.icon className="size-4" /> {item.label}
        </Link>
      ))}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="hidden w-64 shrink-0 flex-col bg-sidebar p-4 lg:flex">
        <div className="px-2 py-3 [&_a]:text-sidebar-foreground"><Logo light /></div>
        <div className="mt-6 flex-1">{nav}</div>
        <div className="rounded-xl bg-sidebar-accent p-3 text-sm text-sidebar-foreground">
          <p className="font-semibold">{user.name}</p>
          <p className="truncate text-xs opacity-70">{user.email}</p>
        </div>
      </aside>
      {open && (
        <div className="fixed inset-0 z-40 bg-foreground/40 lg:hidden" onClick={() => setOpen(false)}>
          <aside className="h-full w-64 bg-sidebar p-4" onClick={(e) => e.stopPropagation()}>
            <div className="mb-6 flex items-center justify-between px-2"><Logo light /><Button variant="ghost" size="icon" className="text-sidebar-foreground" onClick={() => setOpen(false)}><X /></Button></div>
            {nav}
          </aside>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-background/85 px-4 backdrop-blur md:px-8">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu /></Button>
            <p className="text-sm text-muted-foreground">Welcome back, <span className="font-semibold text-foreground">{user.name.split(" ")[0]}</span></p>
          </div>
          <div className="flex items-center gap-1">
            <Notifications />
            <Button variant="ghost" size="icon" aria-label="Sign out" onClick={() => { logout(); navigate({ to: "/login", replace: true }); }}><LogOut /></Button>
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 md:p-8"><Outlet /></main>
      </div>
    </div>
  );
}

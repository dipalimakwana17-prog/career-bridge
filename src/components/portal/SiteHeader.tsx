import { Link, useNavigate } from "@tanstack/react-router";
import { BriefcaseBusiness, LogOut, LayoutDashboard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { dashboardPath, useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";

export function Logo({ light }: { light?: boolean | undefined }) {
  return (
    <Link to="/" className={cn("flex items-center gap-2 font-display text-xl font-extrabold", light ? "text-primary-foreground" : "text-foreground")}>
      <span className="grid size-8 place-items-center rounded-lg bg-accent text-accent-foreground"><BriefcaseBusiness className="size-4" /></span>
      Hirely
    </Link>
  );
}

export function SiteHeader({ transparent }: { transparent?: boolean }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const light = transparent;
  return (
    <header className={cn("z-20 w-full", transparent ? "absolute top-0" : "sticky top-0 border-b bg-background/85 backdrop-blur")}>
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 md:px-6">
        <div className="flex items-center gap-8">
          <Logo light={light} />
          <nav className={cn("hidden gap-6 text-sm font-medium md:flex", light ? "text-primary-foreground/80" : "text-muted-foreground")}>
            <Link to="/jobs" className="hover:text-accent">Find jobs</Link>
            <Link to="/register" search={{ role: "recruiter" }} className="hover:text-accent">For employers</Link>
          </nav>
        </div>
        <div className="flex items-center gap-2">
          {user ? (
            <>
              <Button variant={light ? "hero" : "default"} size="sm" onClick={() => navigate({ to: dashboardPath(user.role) })}>
                <LayoutDashboard /> Dashboard
              </Button>
              <Button variant="ghost" size="icon" className={cn(light && "text-primary-foreground hover:bg-primary-foreground/10")} aria-label="Sign out" onClick={() => { logout(); navigate({ to: "/" }); }}>
                <LogOut />
              </Button>
            </>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm" className={cn(light && "text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground")}>
                <Link to="/login">Sign in</Link>
              </Button>
              <Button asChild variant={light ? "hero" : "default"} size="sm"><Link to="/register">Get started</Link></Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

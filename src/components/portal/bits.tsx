import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { ApplicationStatus, Company } from "@/lib/api/types";

const logoTone: Record<string, string> = {
  "1": "bg-primary text-primary-foreground",
  "2": "bg-accent text-accent-foreground",
  "3": "bg-info text-primary-foreground",
  "4": "bg-chart-4 text-primary-foreground",
  "5": "bg-secondary text-secondary-foreground",
};

export function CompanyLogo({ company, size = "md" }: { company: Pick<Company, "logo" | "color" | "name">; size?: "sm" | "md" | "lg" }) {
  const s = size === "sm" ? "size-9 text-xs" : size === "lg" ? "size-16 text-xl" : "size-12 text-sm";
  return (
    <div className={cn("grid shrink-0 place-items-center overflow-hidden rounded-xl font-display font-bold", s, logoTone[company.color] ?? logoTone["1"])}>
      {/^https?:\/\//.test(company.logo) ? <img src={company.logo} alt={`${company.name} logo`} className="h-full w-full object-cover" /> : company.logo}
    </div>
  );
}

const statusTone: Record<ApplicationStatus, string> = {
  Applied: "bg-secondary text-secondary-foreground",
  "Under Review": "bg-info/15 text-info",
  Shortlisted: "bg-accent/25 text-accent-foreground",
  "Interview Scheduled": "bg-primary/12 text-primary",
  Selected: "bg-success/15 text-success",
  Rejected: "bg-destructive/12 text-destructive",
  Withdrawn: "bg-muted text-muted-foreground",
};

export function StatusBadge({ status }: { status: ApplicationStatus }) {
  return <Badge variant="outline" className={cn("border-transparent font-semibold", statusTone[status])}>{status}</Badge>;
}

export function StatCard({ label, value, icon: Icon, hint, i = 0 }: { label: string; value: ReactNode; icon: LucideIcon; hint?: string; i?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: i * 0.05 }}
      className="rounded-2xl border bg-card p-5 shadow-soft"
    >
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{label}</p>
        <div className="grid size-9 place-items-center rounded-lg bg-secondary text-primary"><Icon className="size-4" /></div>
      </div>
      <p className="mt-3 font-display text-3xl font-bold">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </motion.div>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold md:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-muted-foreground">{subtitle}</p>}
      </div>
      {actions}
    </div>
  );
}

export function Panel({ title, children, action, className }: { title?: string; children: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-2xl border bg-card p-5 shadow-soft", className)}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Empty({ text }: { text: string }) {
  return <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">{text}</p>;
}

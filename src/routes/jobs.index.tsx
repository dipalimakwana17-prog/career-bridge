import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { SiteHeader } from "@/components/portal/SiteHeader";
import { JobCard } from "@/components/portal/JobCard";
import { Empty } from "@/components/portal/bits";
import { companyService, jobService } from "@/lib/api/services";
import { useSavedJobs } from "@/hooks/use-saved";
import type { JobFilters } from "@/lib/api/types";

export const Route = createFileRoute("/jobs/")({
  validateSearch: (s: Record<string, unknown>): JobFilters => ({
    q: (s.q as string) || undefined,
    location: (s.location as string) || undefined,
    type: (s.type as string) || undefined,
    workMode: (s.workMode as string) || undefined,
    experience: (s.experience as string) || undefined,
    industry: (s.industry as string) || undefined,
    companyId: (s.companyId as string) || undefined,
    minSalary: s.minSalary ? Number(s.minSalary) : undefined,
    page: s.page ? Number(s.page) : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Browse jobs — Hirely" },
      { name: "description", content: "Filter jobs by location, salary, experience, job type, industry and company." },
      { property: "og:title", content: "Browse jobs — Hirely" },
      { property: "og:description", content: "Filter jobs by location, salary, experience, job type, industry and company." },
    ],
  }),
  component: JobsPage,
});

const ALL = "__all";
const FILTERS: Array<{ key: keyof JobFilters; label: string; options: string[] }> = [
  { key: "type", label: "Job type", options: ["Full-time", "Part-time", "Contract", "Internship"] },
  { key: "workMode", label: "Work mode", options: ["Remote", "Hybrid", "On-site"] },
  { key: "experience", label: "Experience", options: ["Entry", "Mid", "Senior", "Lead"] },
  { key: "industry", label: "Industry", options: ["Software", "Fintech", "Healthcare", "E-commerce", "Design", "Energy"] },
];

function JobsPage() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/jobs/" });
  const [q, setQ] = useState(search.q ?? "");
  const [loc, setLoc] = useState(search.location ?? "");
  const [showFilters, setShowFilters] = useState(false);
  const page = search.page ?? 1;
  const set = (patch: Partial<JobFilters>) => navigate({ search: (prev) => ({ ...prev, ...patch, page: undefined }) });

  const { data, isLoading } = useQuery({
    queryKey: ["jobs", search],
    queryFn: () => jobService.list({ ...search, pageSize: 8 }),
    placeholderData: keepPreviousData,
  });
  const { data: companies = [] } = useQuery({ queryKey: ["companies"], queryFn: companyService.list });
  const saved = useSavedJobs();
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  const filterPanel = (
    <div className="space-y-5">
      {FILTERS.map((f) => (
        <div key={f.key} className="space-y-2">
          <Label>{f.label}</Label>
          <Select value={(search[f.key] as string) ?? ALL} onValueChange={(v) => set({ [f.key]: v === ALL ? undefined : v })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Any</SelectItem>
              {f.options.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      ))}
      <div className="space-y-2">
        <Label>Company</Label>
        <Select value={search.companyId ?? ALL} onValueChange={(v) => set({ companyId: v === ALL ? undefined : v })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Any</SelectItem>
            {companies.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label>Minimum salary</Label>
        <Select value={search.minSalary ? String(search.minSalary) : ALL} onValueChange={(v) => set({ minSalary: v === ALL ? undefined : Number(v) })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Any</SelectItem>
            {[500000, 1000000, 2000000, 3000000, 5000000].map((n) => <SelectItem key={n} value={String(n)}>₹{n / 100000}L+ / yr</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <Button variant="outline" className="w-full" onClick={() => { setQ(""); setLoc(""); navigate({ search: {} }); }}>
        <X /> Clear all
      </Button>
    </div>
  );

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <div className="border-b bg-secondary/40">
        <div className="mx-auto max-w-7xl px-4 py-8 md:px-6">
          <h1 className="text-3xl font-bold">Find your next role</h1>
          <form onSubmit={(e) => { e.preventDefault(); set({ q: q || undefined, location: loc || undefined }); }} className="mt-4 flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Title, skill or company" className="h-11 bg-card pl-9" />
            </div>
            <Input value={loc} onChange={(e) => setLoc(e.target.value)} placeholder="Location" className="h-11 bg-card sm:w-56" />
            <Button type="submit" size="lg" className="h-11">Search</Button>
            <Button type="button" variant="outline" className="h-11 lg:hidden" onClick={() => setShowFilters((s) => !s)}><SlidersHorizontal /> Filters</Button>
          </form>
        </div>
      </div>
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 md:px-6 lg:grid-cols-[260px_1fr]">
        <aside className={showFilters ? "block" : "hidden lg:block"}>{filterPanel}</aside>
        <div>
          <p className="mb-4 text-sm text-muted-foreground">{data ? `${data.total} jobs found` : "Searching…"}</p>
          <div className="grid gap-4 xl:grid-cols-2">
            {isLoading && Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-44 rounded-2xl" />)}
            {data?.items.map((j) => <JobCard key={j.id} job={j} saved={saved.ids.has(j.id)} onToggleSave={() => saved.toggle(j.id)} />)}
          </div>
          {data && data.total === 0 && <Empty text="No jobs match these filters. Try widening your search." />}
          {pages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-2">
              <Button variant="outline" disabled={page <= 1} onClick={() => navigate({ search: (p) => ({ ...p, page: page - 1 }) })}>Previous</Button>
              <span className="px-3 text-sm text-muted-foreground">Page {page} of {pages}</span>
              <Button variant="outline" disabled={page >= pages} onClick={() => navigate({ search: (p) => ({ ...p, page: page + 1 }) })}>Next</Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

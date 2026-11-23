import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { useState } from "react";
import { ArrowRight, Building2, MapPin, Search, Sparkles, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SiteHeader, Logo } from "@/components/portal/SiteHeader";
import { JobCard } from "@/components/portal/JobCard";
import { CompanyLogo } from "@/components/portal/bits";
import { companyService, jobService } from "@/lib/api/services";
import { useSavedJobs } from "@/hooks/use-saved";
import hero from "@/assets/hero-professional.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Hirely — Find work that fits your life" },
      { name: "description", content: "Search thousands of jobs, apply in one click and track every application on Hirely." },
      { property: "og:title", content: "Hirely — Find work that fits your life" },
      { property: "og:description", content: "Search thousands of jobs, apply in one click and track every application on Hirely." },
    ],
  }),
  component: Home,
});

function Home() {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [location, setLocation] = useState("");
  const { data: jobs } = useQuery({ queryKey: ["jobs", { pageSize: 6 }], queryFn: () => jobService.list({ pageSize: 6 }) });
  const { data: companies = [] } = useQuery({ queryKey: ["companies"], queryFn: companyService.list });
  const saved = useSavedJobs();

  return (
    <div>
      <section className="bg-hero relative overflow-hidden text-primary-foreground">
        <SiteHeader transparent />
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 pb-20 pt-32 md:px-6 lg:grid-cols-[1.2fr_1fr]">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <span className="inline-flex items-center gap-2 rounded-full border border-primary-foreground/20 px-3 py-1 text-xs font-medium text-primary-foreground/80">
              <Sparkles className="size-3.5 text-accent" /> {jobs?.total ?? 0} live roles from verified employers
            </span>
            <h1 className="mt-5 text-5xl font-extrabold leading-[1.02] md:text-7xl">
              Work that <span className="text-accent">fits</span> the life you want.
            </h1>
            <p className="mt-5 max-w-lg text-lg text-primary-foreground/75">
              Search roles from teams that care, apply in one click, and always know where you stand.
            </p>
            <form
              onSubmit={(e) => { e.preventDefault(); navigate({ to: "/jobs", search: { q, location } }); }}
              className="mt-8 flex flex-col gap-2 rounded-2xl bg-card p-2 shadow-lift sm:flex-row"
            >
              <div className="flex flex-1 items-center gap-2 px-3 text-foreground">
                <Search className="size-4 text-muted-foreground" />
                <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Job title, skill or company" className="border-0 shadow-none focus-visible:ring-0" />
              </div>
              <div className="flex flex-1 items-center gap-2 border-t px-3 text-foreground sm:border-l sm:border-t-0">
                <MapPin className="size-4 text-muted-foreground" />
                <Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="City or remote" className="border-0 shadow-none focus-visible:ring-0" />
              </div>
              <Button type="submit" size="lg" variant="hero">Search jobs</Button>
            </form>
            <div className="mt-8 flex gap-8 text-sm text-primary-foreground/70">
              <div><p className="font-display text-2xl font-bold text-primary-foreground">{jobs?.total ?? 0}</p>open roles</div>
              <div><p className="font-display text-2xl font-bold text-primary-foreground">{companies.length}</p>companies</div>
              <div><p className="font-display text-2xl font-bold text-primary-foreground">100%</p>secure accounts</div>
            </div>
          </motion.div>
          <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6, delay: 0.1 }} className="relative hidden lg:block">
            <img src={hero} alt="Professional working on a laptop in a bright office" className="aspect-[4/5] w-full rounded-3xl object-cover shadow-lift" />
            <div className="absolute -left-8 bottom-10 rounded-2xl bg-card p-4 text-foreground shadow-lift">
              <p className="text-xs text-muted-foreground">Application updates</p>
              <p className="font-semibold">Every status change, all in one place.</p>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 md:px-6">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold">Fresh openings</h2>
            <p className="text-muted-foreground">Hand-picked roles posted in the last few days.</p>
          </div>
          <Button asChild variant="outline"><Link to="/jobs">Browse all <ArrowRight /></Link></Button>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {jobs?.items.map((j) => <JobCard key={j.id} job={j} saved={saved.ids.has(j.id)} onToggleSave={() => saved.toggle(j.id)} />)}
        </div>
        {jobs && jobs.total === 0 && <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">No jobs have been posted yet. Check back soon.</p>}
      </section>

      <section className="border-y bg-secondary/50">
        <div className="mx-auto max-w-7xl px-4 py-14 md:px-6">
          <h2 className="mb-6 text-2xl font-bold">Teams hiring now</h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
            {companies.map((c) => (
              <Link key={c.id} to="/jobs" search={{ companyId: c.id }} className="card-lift flex flex-col items-center gap-2 rounded-2xl border bg-card p-5 text-center">
                <CompanyLogo company={c} />
                <p className="text-sm font-semibold">{c.name}</p>
                <p className="text-xs text-muted-foreground">{c.industry}</p>
              </Link>
            ))}
          </div>
          {companies.length === 0 && <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">Employer companies will appear here when they join.</p>}
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-6 px-4 py-16 md:grid-cols-2 md:px-6">
        <div className="rounded-3xl bg-primary p-8 text-primary-foreground">
          <Users className="size-8 text-accent" />
          <h3 className="mt-4 text-2xl font-bold">Looking for work?</h3>
          <p className="mt-2 text-primary-foreground/75">Build your profile once, apply anywhere, and track every step.</p>
          <Button asChild variant="hero" className="mt-6"><Link to="/register" search={{ role: "candidate" }}>Create a profile</Link></Button>
        </div>
        <div className="rounded-3xl bg-accent p-8 text-accent-foreground">
          <Building2 className="size-8" />
          <h3 className="mt-4 text-2xl font-bold">Hiring?</h3>
          <p className="mt-2 opacity-80">Post a job in minutes, review applicants and schedule interviews in one place.</p>
          <Button asChild className="mt-6"><Link to="/register" search={{ role: "recruiter" }}>Post a job</Link></Button>
        </div>
      </section>

      <footer className="border-t">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-sm text-muted-foreground md:px-6">
          <Logo />
          <p>© {new Date().getFullYear()} Hirely. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}

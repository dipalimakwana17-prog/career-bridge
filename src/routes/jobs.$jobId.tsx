import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, Bookmark, BookmarkCheck, Briefcase, CalendarDays, CheckCircle2, MapPin, Users, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SiteHeader } from "@/components/portal/SiteHeader";
import { CompanyLogo, Panel } from "@/components/portal/bits";
import { applicationService, jobService } from "@/lib/api/services";
import { useAuth } from "@/hooks/use-auth";
import { useSavedJobs } from "@/hooks/use-saved";
import { ago, date, salaryRange } from "@/lib/format";

export const Route = createFileRoute("/jobs/$jobId")({
  head: () => ({
    meta: [
      { title: "Job details — Hirely" },
      { name: "description", content: "Read the full job description, responsibilities and requirements, then apply in one click." },
      { property: "og:title", content: "Job details — Hirely" },
      { property: "og:description", content: "Read the full job description and apply in one click." },
    ],
  }),
  component: JobDetail,
});

function JobDetail() {
  const { jobId } = Route.useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const saved = useSavedJobs();
  const { data: job, isLoading } = useQuery({ queryKey: ["job", jobId], queryFn: () => jobService.get(jobId) });
  const { data: mine = [] } = useQuery({ queryKey: ["my-applications"], queryFn: applicationService.mine, enabled: user?.role === "candidate" });
  const existing = mine.find((a) => a.jobId === jobId && a.status !== "Withdrawn");

  const apply = useMutation({
    mutationFn: () => applicationService.apply(jobId),
    onSuccess: () => {
      toast.success("Application sent! Track it from your dashboard.");
      qc.invalidateQueries({ queryKey: ["my-applications"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const onApply = () => {
    if (!user) { toast.info("Sign in to apply"); navigate({ to: "/login" }); return; }
    if (user.role !== "candidate") { toast.error("Only job seekers can apply"); return; }
    apply.mutate();
  };

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <div className="mx-auto max-w-6xl px-4 py-8 md:px-6">
        <Button asChild variant="ghost" size="sm" className="mb-4"><Link to="/jobs"><ArrowLeft /> Back to jobs</Link></Button>
        {isLoading || !job ? (
          <Skeleton className="h-96 rounded-2xl" />
        ) : (
          <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
            <div className="space-y-6">
              <Panel>
                <div className="flex flex-wrap items-start gap-4">
                  <CompanyLogo company={job.company} size="lg" />
                  <div className="flex-1">
                    <h1 className="text-3xl font-bold">{job.title}</h1>
                    <p className="text-muted-foreground">{job.company.name} · Posted {ago(job.postedAt)}</p>
                  </div>
                </div>
                <div className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
                  <span className="flex items-center gap-2"><MapPin className="size-4 text-primary" />{job.location} · {job.workMode}</span>
                  <span className="flex items-center gap-2"><Briefcase className="size-4 text-primary" />{job.type} · {job.experience} level</span>
                  <span className="flex items-center gap-2"><Wallet className="size-4 text-primary" />{salaryRange(job.salaryMin, job.salaryMax)}</span>
                  <span className="flex items-center gap-2"><Users className="size-4 text-primary" />{job.vacancies} opening(s) · {job.applicants} applicants</span>
                </div>
              </Panel>
              <Panel title="About the role"><p className="leading-relaxed text-muted-foreground">{job.description}</p></Panel>
              <Panel title="Responsibilities">
                <ul className="space-y-2">{job.responsibilities.map((r) => <li key={r} className="flex gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />{r}</li>)}</ul>
              </Panel>
              <Panel title="Qualifications">
                <ul className="space-y-2">{job.qualifications.map((r) => <li key={r} className="flex gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-accent" />{r}</li>)}</ul>
              </Panel>
              <Panel title="Skills"><div className="flex flex-wrap gap-2">{job.skills.map((s) => <Badge key={s} variant="secondary" className="px-3 py-1">{s}</Badge>)}</div></Panel>
            </div>
            <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
              <Panel>
                {existing ? (
                  <Button className="w-full" size="lg" disabled>Applied · {existing.status}</Button>
                ) : (
                  <Button className="w-full" size="lg" variant="hero" onClick={onApply} disabled={apply.isPending || job.status !== "active"}>
                    {job.status !== "active" ? "No longer accepting" : apply.isPending ? "Sending…" : "Apply now"}
                  </Button>
                )}
                <Button variant="outline" className="mt-2 w-full" onClick={() => saved.toggle(job.id)}>
                  {saved.ids.has(job.id) ? <><BookmarkCheck /> Saved</> : <><Bookmark /> Save job</>}
                </Button>
                <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground"><CalendarDays className="size-4" /> Apply by {date(job.deadline)}</p>
              </Panel>
              <Panel title={`About ${job.company.name}`}>
                <p className="text-sm text-muted-foreground">{job.company.description}</p>
                <dl className="mt-3 space-y-1 text-sm">
                  <div className="flex justify-between"><dt className="text-muted-foreground">Industry</dt><dd>{job.company.industry}</dd></div>
                  <div className="flex justify-between"><dt className="text-muted-foreground">Size</dt><dd>{job.company.size}</dd></div>
                  <div className="flex justify-between"><dt className="text-muted-foreground">HQ</dt><dd>{job.company.location}</dd></div>
                </dl>
              </Panel>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}

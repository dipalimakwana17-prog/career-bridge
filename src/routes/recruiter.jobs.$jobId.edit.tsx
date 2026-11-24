import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { JobForm } from "@/components/portal/JobForm";
import { PageHeader, Panel } from "@/components/portal/bits";
import { jobService } from "@/lib/api/services";

export const Route = createFileRoute("/recruiter/jobs/$jobId/edit")({
  head: () => ({ meta: [
    { title: "Edit job posting — Hirely" },
    { name: "description", content: "Update your job details, requirements and application deadline." },
    { property: "og:title", content: "Edit job posting — Hirely" },
    { property: "og:description", content: "Update your job details, requirements and application deadline." },
  ] }),
  component: EditJob,
});

function EditJob() {
  const { jobId } = Route.useParams();
  const { data: job, isLoading, error } = useQuery({ queryKey: ["job", jobId], queryFn: () => jobService.get(jobId) });
  if (isLoading) return <div><PageHeader title="Edit job" /><Panel><p className="text-sm text-muted-foreground">Loading job details…</p></Panel></div>;
  if (error || !job) return <div><PageHeader title="Edit job" /><Panel><p role="alert" className="text-sm text-destructive">{error?.message ?? "Job not found."}</p></Panel></div>;
  return <div><PageHeader title="Edit job posting" subtitle={`Update ${job.title} at ${job.company.name}.`} /><JobForm job={job} /></div>;
}

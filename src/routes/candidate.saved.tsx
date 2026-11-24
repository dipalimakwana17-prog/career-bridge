import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Empty, PageHeader } from "@/components/portal/bits";
import { JobCard } from "@/components/portal/JobCard";
import { savedService } from "@/lib/api/services";
import { useSavedJobs } from "@/hooks/use-saved";

export const Route = createFileRoute("/candidate/saved")({
  head: () => ({ meta: [
    { title: "Saved jobs — Hirely" },
    { name: "description", content: "Review and apply to the jobs you saved." },
    { property: "og:title", content: "Saved jobs — Hirely" },
    { property: "og:description", content: "Review and apply to the jobs you saved." },
  ] }),
  component: SavedJobs,
});

function SavedJobs() {
  const { data: jobs = [], isLoading } = useQuery({ queryKey: ["saved"], queryFn: savedService.list });
  const saved = useSavedJobs();
  return (
    <div>
      <PageHeader title="Saved jobs" subtitle="Keep interesting roles here until you are ready to apply." />
      <div className="grid gap-4 xl:grid-cols-2">
        {jobs.map((job) => <JobCard key={job.id} job={job} saved={saved.ids.has(job.id)} onToggleSave={() => saved.toggle(job.id)} />)}
      </div>
      {!isLoading && jobs.length === 0 && <Empty text="No saved jobs yet. Use the bookmark on any job to add it here." />}
    </div>
  );
}

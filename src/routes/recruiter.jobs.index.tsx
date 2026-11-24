import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CalendarDays, MapPin, Pencil, PlusCircle, Trash2, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Empty, PageHeader, Panel } from "@/components/portal/bits";
import { jobService } from "@/lib/api/services";
import { date, salaryRange } from "@/lib/format";

export const Route = createFileRoute("/recruiter/jobs/")({
  head: () => ({ meta: [
    { title: "Manage job postings — Hirely" },
    { name: "description", content: "Edit, close, reopen or delete your job postings." },
    { property: "og:title", content: "Manage job postings — Hirely" },
    { property: "og:description", content: "Edit, close, reopen or delete your job postings." },
  ] }),
  component: RecruiterJobs,
});

function RecruiterJobs() {
  const queryClient = useQueryClient();
  const { data: jobs = [], isLoading } = useQuery({ queryKey: ["recruiter-jobs"], queryFn: jobService.mine });
  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["recruiter-jobs"] }),
      queryClient.invalidateQueries({ queryKey: ["jobs"] }),
    ]);
  };
  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: "active" | "closed" }) => jobService.update(id, { status }),
    onSuccess: async () => { toast.success("Job status updated"); await invalidate(); },
    onError: (error: Error) => toast.error(error.message),
  });
  const remove = useMutation({
    mutationFn: jobService.remove,
    onSuccess: async () => { toast.success("Job deleted"); await invalidate(); },
    onError: (error: Error) => toast.error(error.message),
  });

  return (
    <div>
      <PageHeader title="Job postings" subtitle="Manage every role you have published." actions={<Button asChild><Link to="/recruiter/post-job"><PlusCircle /> Post a job</Link></Button>} />
      <div className="space-y-4">
        {jobs.map((job) => (
          <Panel key={job.id}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2"><h2 className="font-display text-xl font-semibold">{job.title}</h2><Badge variant={job.status === "active" ? "default" : "secondary"} className="capitalize">{job.status}</Badge></div>
                <p className="mt-1 text-sm text-muted-foreground">{job.company.name} · {salaryRange(job.salaryMin, job.salaryMax)}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button asChild variant="outline" size="sm"><Link to="/recruiter/jobs/$jobId/edit" params={{ jobId: job.id }}><Pencil /> Edit</Link></Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild><Button variant="ghost" size="sm" className="text-destructive"><Trash2 /> Delete</Button></AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader><AlertDialogTitle>Delete {job.title}?</AlertDialogTitle><AlertDialogDescription>This permanently removes the job and its applications. This cannot be undone. Close the job instead if you want to keep applicant history.</AlertDialogDescription></AlertDialogHeader>
                    <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => remove.mutate(job.id)}>Delete job</AlertDialogAction></AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5"><MapPin className="size-4" />{job.location} · {job.workMode}</span>
              <span className="flex items-center gap-1.5"><Users className="size-4" />{job.applicants} applicants · {job.vacancies} vacancies</span>
              <span className="flex items-center gap-1.5"><CalendarDays className="size-4" />Deadline {date(job.deadline)}</span>
            </div>
            <div className="mt-4 flex flex-wrap gap-2 border-t pt-4">
              <Button variant="outline" size="sm" onClick={() => updateStatus.mutate({ id: job.id, status: job.status === "active" ? "closed" : "active" })} disabled={updateStatus.isPending}>{job.status === "active" ? "Close applications" : "Reopen job"}</Button>
              <Button asChild variant="ghost" size="sm"><Link to="/recruiter/applicants" search={{ job: job.id }}>View applicants</Link></Button>
            </div>
          </Panel>
        ))}
      </div>
      {!isLoading && jobs.length === 0 && <Empty text="You have not posted any jobs yet. Create your first listing to start hiring." />}
    </div>
  );
}

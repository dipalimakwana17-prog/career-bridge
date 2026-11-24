import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CalendarClock, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Empty, PageHeader, Panel, StatusBadge } from "@/components/portal/bits";
import { applicationService } from "@/lib/api/services";
import { date, dateTime } from "@/lib/format";

export const Route = createFileRoute("/candidate/applications")({
  head: () => ({ meta: [
    { title: "My applications — Hirely" },
    { name: "description", content: "Track every job application and manage your active applications." },
    { property: "og:title", content: "My applications — Hirely" },
    { property: "og:description", content: "Track every job application and manage your active applications." },
  ] }),
  component: CandidateApplications,
});

function CandidateApplications() {
  const queryClient = useQueryClient();
  const { data: applications = [], isLoading } = useQuery({ queryKey: ["my-applications"], queryFn: applicationService.mine });
  const withdraw = useMutation({
    mutationFn: applicationService.withdraw,
    onSuccess: async () => {
      toast.success("Application withdrawn");
      await queryClient.invalidateQueries({ queryKey: ["my-applications"] });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  return (
    <div>
      <PageHeader title="My applications" subtitle="See the latest status and interview details for each role." />
      {isLoading ? <Panel><p className="text-sm text-muted-foreground">Loading your applications…</p></Panel> : (
        <div className="space-y-4">
          {applications.map((application) => (
            <Panel key={application.id}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <Link to="/jobs/$jobId" params={{ jobId: application.jobId }} className="font-display text-xl font-semibold hover:text-primary">{application.job.title}</Link>
                  <p className="mt-1 text-muted-foreground">{application.job.company.name}</p>
                  <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground"><MapPin className="size-4" />{application.job.location} · {application.job.workMode}</p>
                </div>
                <StatusBadge status={application.status} />
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-sm">
                <div className="space-y-1 text-muted-foreground">
                  <p>Applied on {date(application.appliedAt)}</p>
                  {application.interviewAt && <p className="flex items-center gap-1.5 font-medium text-foreground"><CalendarClock className="size-4 text-primary" />{dateTime(application.interviewAt)} · {application.interviewMode ?? "Video"}</p>}
                </div>
                {!["Withdrawn", "Rejected", "Selected"].includes(application.status) && (
                  <AlertDialog>
                    <AlertDialogTrigger asChild><Button variant="outline" size="sm">Withdraw application</Button></AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Withdraw this application?</AlertDialogTitle>
                        <AlertDialogDescription>The employer will see that you withdrew. You can apply again while the job remains open.</AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Keep application</AlertDialogCancel>
                        <AlertDialogAction onClick={() => withdraw.mutate(application.id)}>Withdraw</AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                )}
              </div>
            </Panel>
          ))}
          {applications.length === 0 && <Empty text="No applications yet. Browse jobs and apply to start tracking your progress." />}
        </div>
      )}
    </div>
  );
}

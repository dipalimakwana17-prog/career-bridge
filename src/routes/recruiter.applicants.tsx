import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CalendarClock, Download, Mail } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Empty, PageHeader, Panel, StatusBadge } from "@/components/portal/bits";
import { applicationService, jobService, notificationService } from "@/lib/api/services";
import { date, dateTime } from "@/lib/format";
import { APPLICATION_STATUSES, type Application, type ApplicationStatus, type Interview } from "@/lib/api/types";

export const Route = createFileRoute("/recruiter/applicants")({
  validateSearch: (search: Record<string, unknown>): { job?: string } => typeof search.job === "string" && search.job ? { job: search.job } : {},
  head: () => ({ meta: [
    { title: "Review applicants — Hirely" },
    { name: "description", content: "Review candidates, open résumés, update statuses and schedule interviews." },
    { property: "og:title", content: "Review applicants — Hirely" },
    { property: "og:description", content: "Review candidates, open résumés, update statuses and schedule interviews." },
  ] }),
  component: RecruiterApplicants,
});

function RecruiterApplicants() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/recruiter/applicants" });
  const queryClient = useQueryClient();
  const { data: jobs = [] } = useQuery({ queryKey: ["recruiter-jobs"], queryFn: jobService.mine });
  const { data: applications = [], isLoading } = useQuery({ queryKey: ["recruiter-applications", search.job], queryFn: () => applicationService.forRecruiter(search.job) });
  const [selected, setSelected] = useState<Application | null>(null);
  const [dialog, setDialog] = useState<"schedule" | "notify" | null>(null);
  const [interviewAt, setInterviewAt] = useState("");
  const [interviewMode, setInterviewMode] = useState<Interview["mode"]>("Video");
  const [noticeTitle, setNoticeTitle] = useState("");
  const [noticeBody, setNoticeBody] = useState("");

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["recruiter-applications"] }),
      queryClient.invalidateQueries({ queryKey: ["interviews"] }),
      queryClient.invalidateQueries({ queryKey: ["recruiter-jobs"] }),
    ]);
  };
  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: ApplicationStatus }) => applicationService.updateStatus(id, status),
    onSuccess: async () => { toast.success("Application status updated"); await refresh(); },
    onError: (error: Error) => toast.error(error.message),
  });
  const schedule = useMutation({
    mutationFn: () => {
      if (!selected) throw new Error("Choose an applicant first.");
      if (!interviewAt) throw new Error("Choose an interview date and time.");
      return applicationService.scheduleInterview(selected.id, { at: new Date(interviewAt).toISOString(), mode: interviewMode });
    },
    onSuccess: async () => { toast.success("Interview scheduled and candidate notified"); setDialog(null); await refresh(); },
    onError: (error: Error) => toast.error(error.message),
  });
  const notify = useMutation({
    mutationFn: () => {
      if (!selected) throw new Error("Choose an applicant first.");
      if (!noticeTitle.trim() || !noticeBody.trim()) throw new Error("Enter a notification title and message.");
      return notificationService.send({ candidateId: selected.candidateId, title: noticeTitle.trim(), body: noticeBody.trim() });
    },
    onSuccess: () => { toast.success("Notification sent"); setDialog(null); setNoticeTitle(""); setNoticeBody(""); },
    onError: (error: Error) => toast.error(error.message),
  });

  const openResume = async (application: Application) => {
    try {
      const url = await applicationService.resumeUrl(application.resumeUrl);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (error) {
      toast.error((error as Error).message);
    }
  };
  const openDialog = (application: Application, kind: "schedule" | "notify") => {
    setSelected(application);
    setInterviewAt(application.interviewAt ? application.interviewAt.slice(0, 16) : "");
    setInterviewMode(application.interviewMode ?? "Video");
    setDialog(kind);
  };

  return (
    <div>
      <PageHeader title="Applicants" subtitle="Review résumés and move each candidate to the right hiring stage." />
      <Panel className="mb-6">
        <div className="max-w-sm space-y-2">
          <Label>Filter by job</Label>
          <Select value={search.job ?? "__all"} onValueChange={(value) => navigate({ search: value === "__all" ? {} : { job: value } })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="__all">All jobs</SelectItem>{jobs.map((job) => <SelectItem key={job.id} value={job.id}>{job.title}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </Panel>
      <div className="space-y-4">
        {applications.map((application) => (
          <Panel key={application.id}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-semibold">{application.candidateName}</h2>
                <p className="text-sm text-muted-foreground">{application.candidateHeadline || application.candidateEmail}</p>
                <p className="mt-2 text-sm">Applied to <span className="font-semibold">{application.job.title}</span> · {date(application.appliedAt)}</p>
              </div>
              <StatusBadge status={application.status} />
            </div>
            {application.candidateSkills.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">{application.candidateSkills.map((skill) => <Badge key={skill} variant="secondary">{skill}</Badge>)}</div>}
            {application.interviewAt && <p className="mt-3 flex items-center gap-2 text-sm font-medium"><CalendarClock className="size-4 text-primary" />{dateTime(application.interviewAt)} · {application.interviewMode ?? "Video"}</p>}
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t pt-4">
              <div className="w-48">
                <Select value={application.status} onValueChange={(status) => updateStatus.mutate({ id: application.id, status: status as ApplicationStatus })} disabled={updateStatus.isPending || application.status === "Withdrawn"}>
                  <SelectTrigger aria-label={`Status for ${application.candidateName}`}><SelectValue /></SelectTrigger>
                  <SelectContent>{APPLICATION_STATUSES.filter((status) => status !== "Withdrawn").map((status) => <SelectItem key={status} value={status}>{status}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <Button variant="outline" size="sm" onClick={() => openResume(application)} disabled={!application.resumeUrl}><Download /> Résumé</Button>
              <Button variant="outline" size="sm" onClick={() => openDialog(application, "schedule")} disabled={application.status === "Withdrawn"}><CalendarClock /> Schedule</Button>
              <Button variant="ghost" size="sm" onClick={() => openDialog(application, "notify")}><Mail /> Notify</Button>
            </div>
          </Panel>
        ))}
      </div>
      {!isLoading && applications.length === 0 && <Empty text="No applicants found for this selection." />}

      <Dialog open={dialog === "schedule"} onOpenChange={(open) => { if (!open) setDialog(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Schedule interview</DialogTitle><DialogDescription>{selected ? `Set the interview details for ${selected.candidateName}.` : "Set interview details."}</DialogDescription></DialogHeader>
          <div className="space-y-2"><Label htmlFor="interview-at">Date and time</Label><Input id="interview-at" type="datetime-local" value={interviewAt} onChange={(e) => setInterviewAt(e.target.value)} /></div>
          <div className="space-y-2"><Label>Interview mode</Label><Select value={interviewMode} onValueChange={(value) => setInterviewMode(value as Interview["mode"])}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{["Video", "Phone", "On-site"].map((mode) => <SelectItem key={mode} value={mode}>{mode}</SelectItem>)}</SelectContent></Select></div>
          <DialogFooter><Button variant="outline" onClick={() => setDialog(null)}>Cancel</Button><Button onClick={() => schedule.mutate()} disabled={schedule.isPending}>{schedule.isPending ? "Scheduling…" : "Schedule interview"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={dialog === "notify"} onOpenChange={(open) => { if (!open) setDialog(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Send a notification</DialogTitle><DialogDescription>{selected ? `Send an update to ${selected.candidateName}.` : "Send a candidate update."}</DialogDescription></DialogHeader>
          <div className="space-y-2"><Label htmlFor="notice-title">Title</Label><Input id="notice-title" value={noticeTitle} onChange={(e) => setNoticeTitle(e.target.value)} placeholder="Update on your application" /></div>
          <div className="space-y-2"><Label htmlFor="notice-body">Message</Label><Textarea id="notice-body" rows={5} value={noticeBody} onChange={(e) => setNoticeBody(e.target.value)} placeholder="Write a clear, helpful update for the candidate." /></div>
          <DialogFooter><Button variant="outline" onClick={() => setDialog(null)}>Cancel</Button><Button onClick={() => notify.mutate()} disabled={notify.isPending}>{notify.isPending ? "Sending…" : "Send notification"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

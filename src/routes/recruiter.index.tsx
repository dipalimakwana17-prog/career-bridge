import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Briefcase, CalendarClock, PlusCircle, UserCheck, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Empty, PageHeader, Panel, StatCard, StatusBadge } from "@/components/portal/bits";
import { applicationService, jobService } from "@/lib/api/services";
import { ago } from "@/lib/format";

export const Route = createFileRoute("/recruiter/")({
  head: () => ({ meta: [
    { title: "Employer overview — Hirely" },
    { name: "description", content: "Monitor job postings, applicants, shortlists and interviews." },
    { property: "og:title", content: "Employer overview — Hirely" },
    { property: "og:description", content: "Monitor job postings, applicants, shortlists and interviews." },
  ] }),
  component: RecruiterOverview,
});

function RecruiterOverview() {
  const { data: jobs = [] } = useQuery({ queryKey: ["recruiter-jobs"], queryFn: jobService.mine });
  const { data: applications = [] } = useQuery({ queryKey: ["recruiter-applications"], queryFn: () => applicationService.forRecruiter() });
  const activeJobs = jobs.filter((job) => job.status === "active").length;
  const shortlisted = applications.filter((application) => application.status === "Shortlisted").length;
  const interviews = applications.filter((application) => application.status === "Interview Scheduled").length;

  return (
    <div>
      <PageHeader title="Recruitment overview" subtitle="Track your open roles and move candidates through the hiring process." actions={<Button asChild><Link to="/recruiter/post-job"><PlusCircle /> Post a job</Link></Button>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active jobs" value={activeJobs} icon={Briefcase} hint={`${jobs.length} total postings`} />
        <StatCard label="Applicants" value={applications.length} icon={Users} hint="Across all your jobs" i={1} />
        <StatCard label="Shortlisted" value={shortlisted} icon={UserCheck} hint="Candidates to consider" i={2} />
        <StatCard label="Interviews" value={interviews} icon={CalendarClock} hint="Currently scheduled" i={3} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Recent applicants" action={<Button asChild variant="link" size="sm"><Link to="/recruiter/applicants">View all</Link></Button>}>
          <div className="space-y-3">
            {applications.slice(0, 5).map((application) => (
              <div key={application.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3">
                <div><p className="font-semibold">{application.candidateName}</p><p className="text-sm text-muted-foreground">{application.job.title} · {ago(application.appliedAt)}</p></div>
                <StatusBadge status={application.status} />
              </div>
            ))}
            {applications.length === 0 && <Empty text="Applications to your jobs will appear here." />}
          </div>
        </Panel>
        <Panel title="Your job postings" action={<Button asChild variant="link" size="sm"><Link to="/recruiter/jobs">Manage jobs</Link></Button>}>
          <div className="space-y-3">
            {jobs.slice(0, 5).map((job) => (
              <div key={job.id} className="flex items-center justify-between gap-3 rounded-xl border p-3">
                <div><p className="font-semibold">{job.title}</p><p className="text-sm text-muted-foreground">{job.applicants} applicants · {job.location}</p></div>
                <span className="text-xs font-semibold capitalize text-muted-foreground">{job.status}</span>
              </div>
            ))}
            {jobs.length === 0 && <Empty text="Post your first job to start receiving applications." />}
          </div>
        </Panel>
      </div>
    </div>
  );
}

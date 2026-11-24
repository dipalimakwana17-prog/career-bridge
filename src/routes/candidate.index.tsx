import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Bookmark, Briefcase, CalendarClock, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Empty, PageHeader, Panel, StatCard, StatusBadge } from "@/components/portal/bits";
import { applicationService, profileService, savedService } from "@/lib/api/services";
import { date, profileCompletion } from "@/lib/format";

export const Route = createFileRoute("/candidate/")({
  head: () => ({ meta: [
    { title: "Job seeker overview — Hirely" },
    { name: "description", content: "Track your applications, interviews, saved jobs and profile progress." },
    { property: "og:title", content: "Job seeker overview — Hirely" },
    { property: "og:description", content: "Track your applications, interviews, saved jobs and profile progress." },
  ] }),
  component: CandidateOverview,
});

function CandidateOverview() {
  const { data: applications = [] } = useQuery({ queryKey: ["my-applications"], queryFn: applicationService.mine });
  const { data: profile } = useQuery({ queryKey: ["profile"], queryFn: profileService.get });
  const { data: saved = [] } = useQuery({ queryKey: ["saved"], queryFn: savedService.list });
  const interviews = applications.filter((application) => application.status === "Interview Scheduled").length;
  const active = applications.filter((application) => !["Rejected", "Withdrawn", "Selected"].includes(application.status)).length;
  const completion = profile ? profileCompletion(profile) : 0;

  return (
    <div>
      <PageHeader title="Your job search at a glance" subtitle="Follow every application and keep your profile ready for employers." actions={<Button asChild><Link to="/jobs">Find jobs <ArrowRight /></Link></Button>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Applications" value={applications.length} icon={FileText} hint={`${active} currently active`} />
        <StatCard label="Interviews" value={interviews} icon={CalendarClock} hint="Scheduled by employers" i={1} />
        <StatCard label="Saved jobs" value={saved.length} icon={Bookmark} hint="Roles in your wishlist" i={2} />
        <StatCard label="Profile strength" value={`${completion}%`} icon={Briefcase} hint="Complete your profile to stand out" i={3} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        <Panel title="Recent applications" action={<Button asChild variant="link" size="sm"><Link to="/candidate/applications">View all</Link></Button>}>
          <div className="space-y-3">
            {applications.slice(0, 5).map((application) => (
              <div key={application.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4">
                <div>
                  <Link to="/jobs/$jobId" params={{ jobId: application.jobId }} className="font-semibold hover:text-primary">{application.job.title}</Link>
                  <p className="text-sm text-muted-foreground">{application.job.company.name} · Applied {date(application.appliedAt)}</p>
                </div>
                <StatusBadge status={application.status} />
              </div>
            ))}
            {applications.length === 0 && <Empty text="You have not applied to any jobs yet. Find a role that fits you." />}
          </div>
        </Panel>
        <Panel title="Profile completion">
          <p className="font-display text-4xl font-bold">{completion}%</p>
          <Progress value={completion} className="mt-4" />
          <p className="mt-3 text-sm text-muted-foreground">Add your résumé, skills, education and experience to help employers learn about you.</p>
          <Button asChild variant="outline" className="mt-5 w-full"><Link to="/candidate/profile">Update profile</Link></Button>
        </Panel>
      </div>
    </div>
  );
}

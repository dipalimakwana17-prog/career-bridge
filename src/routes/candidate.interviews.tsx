import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CalendarClock, Video } from "lucide-react";
import { Empty, PageHeader, Panel } from "@/components/portal/bits";
import { interviewService } from "@/lib/api/services";
import { dateTime } from "@/lib/format";

export const Route = createFileRoute("/candidate/interviews")({
  head: () => ({ meta: [
    { title: "My interviews — Hirely" },
    { name: "description", content: "View upcoming job interviews scheduled by employers." },
    { property: "og:title", content: "My interviews — Hirely" },
    { property: "og:description", content: "View upcoming job interviews scheduled by employers." },
  ] }),
  component: CandidateInterviews,
});

function CandidateInterviews() {
  const { data: interviews = [], isLoading } = useQuery({ queryKey: ["interviews"], queryFn: interviewService.list });
  return (
    <div>
      <PageHeader title="Interviews" subtitle="Your scheduled interview times and formats." />
      <div className="grid gap-4 md:grid-cols-2">
        {interviews.map((interview) => (
          <Panel key={interview.id}>
            <div className="grid size-11 place-items-center rounded-xl bg-secondary text-primary"><CalendarClock /></div>
            <h2 className="mt-4 font-display text-xl font-semibold">{interview.jobTitle}</h2>
            <p className="text-muted-foreground">{interview.company}</p>
            <div className="mt-4 space-y-2 border-t pt-4 text-sm">
              <p className="font-semibold">{dateTime(interview.at)}</p>
              <p className="flex items-center gap-2 text-muted-foreground"><Video className="size-4" />{interview.mode} interview</p>
            </div>
          </Panel>
        ))}
      </div>
      {!isLoading && interviews.length === 0 && <Empty text="No interviews scheduled yet. Scheduled interviews will appear here automatically." />}
    </div>
  );
}

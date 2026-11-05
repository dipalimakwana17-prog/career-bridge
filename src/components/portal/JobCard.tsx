import { Link } from "@tanstack/react-router";
import { Bookmark, BookmarkCheck, Briefcase, MapPin, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CompanyLogo } from "./bits";
import { ago, salaryRange } from "@/lib/format";
import type { Job } from "@/lib/api/types";

export function JobCard({ job, saved, onToggleSave }: { job: Job; saved?: boolean; onToggleSave?: () => void }) {
  return (
    <div className="card-lift group relative rounded-2xl border bg-card p-5 shadow-soft">
      <div className="flex items-start gap-4">
        <CompanyLogo company={job.company} />
        <div className="min-w-0 flex-1">
          <Link to="/jobs/$jobId" params={{ jobId: job.id }} className="font-display text-lg font-semibold after:absolute after:inset-0 hover:text-primary">
            {job.title}
          </Link>
          <p className="text-sm text-muted-foreground">{job.company.name} · {ago(job.postedAt)}</p>
        </div>
        {onToggleSave && (
          <Button variant="ghost" size="icon" className="relative z-10" onClick={onToggleSave} aria-label={saved ? "Remove from saved" : "Save job"}>
            {saved ? <BookmarkCheck className="text-primary" /> : <Bookmark />}
          </Button>
        )}
      </div>
      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
        <span className="flex items-center gap-1"><MapPin className="size-3.5" />{job.location} · {job.workMode}</span>
        <span className="flex items-center gap-1"><Briefcase className="size-3.5" />{job.type} · {job.experience}</span>
        <span className="flex items-center gap-1"><Wallet className="size-3.5" />{salaryRange(job.salaryMin, job.salaryMax)}</span>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {job.skills.map((s) => <Badge key={s} variant="secondary">{s}</Badge>)}
      </div>
    </div>
  );
}

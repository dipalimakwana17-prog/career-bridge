import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Panel } from "./bits";
import { jobService } from "@/lib/api/services";
import type { Job, JobInput } from "@/lib/api/types";

type FormState = {
  title: string;
  location: string;
  description: string;
  responsibilities: string;
  qualifications: string;
  skills: string;
  experience: Job["experience"];
  type: Job["type"];
  workMode: Job["workMode"];
  industry: string;
  salaryMin: string;
  salaryMax: string;
  vacancies: string;
  deadline: string;
  status: Job["status"];
};

const lines = (value: string) => value.split("\n").map((item) => item.trim()).filter(Boolean);
const commaList = (value: string) => value.split(",").map((item) => item.trim()).filter(Boolean);

export function JobForm({ job }: { job?: Job }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<FormState>({
    title: job?.title ?? "",
    location: job?.location ?? "",
    description: job?.description ?? "",
    responsibilities: job?.responsibilities.join("\n") ?? "",
    qualifications: job?.qualifications.join("\n") ?? "",
    skills: job?.skills.join(", ") ?? "",
    experience: job?.experience ?? "Entry",
    type: job?.type ?? "Full-time",
    workMode: job?.workMode ?? "On-site",
    industry: job?.industry ?? "",
    salaryMin: job ? String(job.salaryMin) : "",
    salaryMax: job ? String(job.salaryMax) : "",
    vacancies: job ? String(job.vacancies) : "1",
    deadline: job?.deadline.slice(0, 10) ?? "",
    status: job?.status ?? "active",
  });

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((current) => ({ ...current, [key]: value }));

  const save = useMutation({
    mutationFn: async () => {
      const salaryMin = Number(form.salaryMin || 0);
      const salaryMax = Number(form.salaryMax || 0);
      const vacancies = Number(form.vacancies);
      if (!form.title.trim() || !form.location.trim() || !form.description.trim() || !form.deadline) {
        throw new Error("Complete the job title, location, description and deadline.");
      }
      if (salaryMin < 0 || salaryMax < salaryMin) throw new Error("Maximum salary must be greater than or equal to minimum salary.");
      if (!Number.isInteger(vacancies) || vacancies < 1) throw new Error("Enter at least one vacancy.");
      const input: JobInput = {
        title: form.title.trim(),
        companyId: job?.companyId ?? "",
        location: form.location.trim(),
        description: form.description.trim(),
        responsibilities: lines(form.responsibilities),
        qualifications: lines(form.qualifications),
        skills: commaList(form.skills),
        experience: form.experience,
        type: form.type,
        workMode: form.workMode,
        industry: form.industry.trim(),
        salaryMin,
        salaryMax,
        vacancies,
        deadline: new Date(`${form.deadline}T23:59:59`).toISOString(),
      };
      return job ? jobService.update(job.id, { ...input, status: form.status }) : jobService.create(input);
    },
    onSuccess: async (saved) => {
      toast.success(job ? "Job updated" : "Job posted successfully");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["recruiter-jobs"] }),
        queryClient.invalidateQueries({ queryKey: ["jobs"] }),
        queryClient.invalidateQueries({ queryKey: ["job", saved.id] }),
      ]);
      navigate({ to: "/recruiter/jobs" });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    save.mutate();
  };

  return (
    <form onSubmit={submit} className="space-y-6">
      <Panel title="Role details">
        <div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="job-title">Job title</Label>
            <Input id="job-title" value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Senior Frontend Engineer" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="job-location">Job location</Label>
            <Input id="job-location" value={form.location} onChange={(e) => set("location", e.target.value)} placeholder="Bengaluru" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="job-industry">Industry</Label>
            <Input id="job-industry" value={form.industry} onChange={(e) => set("industry", e.target.value)} placeholder="Software" />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="job-description">Job description</Label>
            <Textarea id="job-description" value={form.description} onChange={(e) => set("description", e.target.value)} rows={6} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="job-responsibilities">Responsibilities</Label>
            <Textarea id="job-responsibilities" value={form.responsibilities} onChange={(e) => set("responsibilities", e.target.value)} rows={6} placeholder="One responsibility per line" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="job-qualifications">Required qualifications</Label>
            <Textarea id="job-qualifications" value={form.qualifications} onChange={(e) => set("qualifications", e.target.value)} rows={6} placeholder="One qualification per line" />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="job-skills">Required skills</Label>
            <Input id="job-skills" value={form.skills} onChange={(e) => set("skills", e.target.value)} placeholder="React, TypeScript, CSS" />
          </div>
        </div>
      </Panel>

      <Panel title="Employment details">
        <div className="grid gap-5 md:grid-cols-3">
          <div className="space-y-2">
            <Label>Experience level</Label>
            <Select value={form.experience} onValueChange={(value) => set("experience", value as Job["experience"])}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{["Entry", "Mid", "Senior", "Lead"].map((value) => <SelectItem key={value} value={value}>{value}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Employment type</Label>
            <Select value={form.type} onValueChange={(value) => set("type", value as Job["type"])}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{["Full-time", "Part-time", "Contract", "Internship"].map((value) => <SelectItem key={value} value={value}>{value}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Work mode</Label>
            <Select value={form.workMode} onValueChange={(value) => set("workMode", value as Job["workMode"])}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{["Remote", "Hybrid", "On-site"].map((value) => <SelectItem key={value} value={value}>{value}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="salary-min">Minimum salary (₹ / year)</Label>
            <Input id="salary-min" type="number" min="0" step="10000" value={form.salaryMin} onChange={(e) => set("salaryMin", e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="salary-max">Maximum salary (₹ / year)</Label>
            <Input id="salary-max" type="number" min="0" step="10000" value={form.salaryMax} onChange={(e) => set("salaryMax", e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="vacancies">Number of vacancies</Label>
            <Input id="vacancies" type="number" min="1" step="1" value={form.vacancies} onChange={(e) => set("vacancies", e.target.value)} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="deadline">Application deadline</Label>
            <Input id="deadline" type="date" value={form.deadline} onChange={(e) => set("deadline", e.target.value)} required />
          </div>
          {job && (
            <div className="space-y-2">
              <Label>Listing status</Label>
              <Select value={form.status} onValueChange={(value) => set("status", value as Job["status"])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                  <SelectItem value="expired">Expired</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        </div>
      </Panel>
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" asChild><Link to="/recruiter/jobs">Cancel</Link></Button>
        <Button type="submit" disabled={save.isPending}>{save.isPending ? "Saving…" : job ? "Save changes" : "Post job"}</Button>
      </div>
    </form>
  );
}

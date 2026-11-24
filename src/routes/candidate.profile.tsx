import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Download, Plus, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader, Panel } from "@/components/portal/bits";
import { applicationService, profileService } from "@/lib/api/services";
import { profileCompletion } from "@/lib/format";
import type { CandidateProfile, Education, Experience } from "@/lib/api/types";

export const Route = createFileRoute("/candidate/profile")({
  head: () => ({ meta: [
    { title: "My profile and résumé — Hirely" },
    { name: "description", content: "Edit your professional profile, skills, experience and résumé." },
    { property: "og:title", content: "My profile and résumé — Hirely" },
    { property: "og:description", content: "Edit your professional profile, skills, experience and résumé." },
  ] }),
  component: CandidateProfilePage,
});

function CandidateProfilePage() {
  const queryClient = useQueryClient();
  const fileInput = useRef<HTMLInputElement>(null);
  const { data } = useQuery({ queryKey: ["profile"], queryFn: profileService.get });
  const [profile, setProfile] = useState<CandidateProfile | null>(null);

  useEffect(() => {
    if (data) setProfile(data);
  }, [data]);

  const save = useMutation({
    mutationFn: (body: CandidateProfile) => profileService.update(body),
    onSuccess: async (updated) => {
      setProfile(updated);
      toast.success("Profile saved");
      await queryClient.invalidateQueries({ queryKey: ["profile"] });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const upload = useMutation({
    mutationFn: profileService.uploadResume,
    onSuccess: async (updated) => {
      setProfile(updated);
      toast.success("Résumé uploaded securely");
      await queryClient.invalidateQueries({ queryKey: ["profile"] });
      if (fileInput.current) fileInput.current.value = "";
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const openResume = async () => {
    if (!profile?.resumeUrl) return;
    try {
      const url = await applicationService.resumeUrl(profile.resumeUrl);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (error) {
      toast.error((error as Error).message);
    }
  };

  if (!profile) return <div><PageHeader title="My profile" /><Panel><p className="text-sm text-muted-foreground">Loading your profile…</p></Panel></div>;

  const set = <K extends keyof CandidateProfile>(key: K, value: CandidateProfile[K]) => setProfile((current) => current ? { ...current, [key]: value } : current);
  const setEducation = (index: number, key: keyof Education, value: string) => setProfile((current) => current ? { ...current, education: current.education.map((item, i) => i === index ? { ...item, [key]: value } : item) } : current);
  const setExperience = (index: number, key: keyof Experience, value: string) => setProfile((current) => current ? { ...current, experience: current.experience.map((item, i) => i === index ? { ...item, [key]: value } : item) } : current);
  const completion = profileCompletion(profile);

  return (
    <div>
      <PageHeader title="My profile" subtitle="Give employers a clear picture of your experience and strengths." actions={<Button onClick={() => save.mutate(profile)} disabled={save.isPending}>{save.isPending ? "Saving…" : "Save profile"}</Button>} />
      <div className="grid gap-6 xl:grid-cols-[1fr_300px]">
        <div className="space-y-6">
          <Panel title="Basic information">
            <div className="grid gap-5 md:grid-cols-2">
              <div className="space-y-2"><Label htmlFor="profile-name">Full name</Label><Input id="profile-name" value={profile.name} onChange={(e) => set("name", e.target.value)} /></div>
              <div className="space-y-2"><Label htmlFor="profile-email">Email</Label><Input id="profile-email" value={profile.email} disabled /></div>
              <div className="space-y-2"><Label htmlFor="profile-phone">Phone</Label><Input id="profile-phone" type="tel" value={profile.phone} onChange={(e) => set("phone", e.target.value)} /></div>
              <div className="space-y-2"><Label htmlFor="profile-location">Location</Label><Input id="profile-location" value={profile.location} onChange={(e) => set("location", e.target.value)} /></div>
              <div className="space-y-2 md:col-span-2"><Label htmlFor="profile-headline">Professional headline</Label><Input id="profile-headline" value={profile.headline} onChange={(e) => set("headline", e.target.value)} placeholder="Frontend developer focused on accessible web apps" /></div>
              <div className="space-y-2 md:col-span-2"><Label htmlFor="profile-about">About</Label><Textarea id="profile-about" rows={5} value={profile.about} onChange={(e) => set("about", e.target.value)} /></div>
            </div>
          </Panel>

          <Panel title="Skills and certifications">
            <div className="grid gap-5">
              <div className="space-y-2"><Label htmlFor="technical-skills">Technical skills</Label><Input id="technical-skills" value={profile.technicalSkills.join(", ")} onChange={(e) => set("technicalSkills", e.target.value.split(",").map((item) => item.trim()).filter(Boolean))} placeholder="React, TypeScript, Node.js" /></div>
              <div className="space-y-2"><Label htmlFor="soft-skills">Soft skills</Label><Input id="soft-skills" value={profile.softSkills.join(", ")} onChange={(e) => set("softSkills", e.target.value.split(",").map((item) => item.trim()).filter(Boolean))} placeholder="Communication, Teamwork" /></div>
              <div className="space-y-2"><Label htmlFor="certifications">Certifications</Label><Input id="certifications" value={profile.certifications.join(", ")} onChange={(e) => set("certifications", e.target.value.split(",").map((item) => item.trim()).filter(Boolean))} placeholder="AWS Certified Developer" /></div>
            </div>
          </Panel>

          <Panel title="Education" action={<Button variant="outline" size="sm" onClick={() => set("education", [...profile.education, { school: "", degree: "", year: "" }])}><Plus /> Add education</Button>}>
            <div className="space-y-4">
              {profile.education.map((item, index) => (
                <div key={index} className="grid gap-3 rounded-xl border p-4 md:grid-cols-3">
                  <Input aria-label={`School ${index + 1}`} placeholder="School or university" value={item.school} onChange={(e) => setEducation(index, "school", e.target.value)} />
                  <Input aria-label={`Degree ${index + 1}`} placeholder="Degree" value={item.degree} onChange={(e) => setEducation(index, "degree", e.target.value)} />
                  <div className="flex gap-2"><Input aria-label={`Graduation year ${index + 1}`} placeholder="Year" value={item.year} onChange={(e) => setEducation(index, "year", e.target.value)} /><Button type="button" variant="ghost" size="icon" aria-label="Remove education" onClick={() => set("education", profile.education.filter((_, i) => i !== index))}><Trash2 /></Button></div>
                </div>
              ))}
              {profile.education.length === 0 && <p className="text-sm text-muted-foreground">Add your most recent education.</p>}
            </div>
          </Panel>

          <Panel title="Experience" action={<Button variant="outline" size="sm" onClick={() => set("experience", [...profile.experience, { company: "", title: "", from: "", to: "", summary: "" }])}><Plus /> Add experience</Button>}>
            <div className="space-y-4">
              {profile.experience.map((item, index) => (
                <div key={index} className="grid gap-3 rounded-xl border p-4 md:grid-cols-2">
                  <Input aria-label={`Experience company ${index + 1}`} placeholder="Company" value={item.company} onChange={(e) => setExperience(index, "company", e.target.value)} />
                  <Input aria-label={`Experience title ${index + 1}`} placeholder="Job title" value={item.title} onChange={(e) => setExperience(index, "title", e.target.value)} />
                  <Input aria-label={`Experience start ${index + 1}`} placeholder="From (e.g. Jan 2023)" value={item.from} onChange={(e) => setExperience(index, "from", e.target.value)} />
                  <div className="flex gap-2"><Input aria-label={`Experience end ${index + 1}`} placeholder="To (e.g. Present)" value={item.to} onChange={(e) => setExperience(index, "to", e.target.value)} /><Button type="button" variant="ghost" size="icon" aria-label="Remove experience" onClick={() => set("experience", profile.experience.filter((_, i) => i !== index))}><Trash2 /></Button></div>
                  <Textarea aria-label={`Experience summary ${index + 1}`} className="md:col-span-2" placeholder="What did you accomplish?" value={item.summary} onChange={(e) => setExperience(index, "summary", e.target.value)} />
                </div>
              ))}
              {profile.experience.length === 0 && <p className="text-sm text-muted-foreground">Add internships, freelance work or previous roles.</p>}
            </div>
          </Panel>

          <Panel title="Professional links">
            <div className="grid gap-5 md:grid-cols-2">
              <div className="space-y-2"><Label htmlFor="linkedin">LinkedIn</Label><Input id="linkedin" type="url" value={profile.linkedin} onChange={(e) => set("linkedin", e.target.value)} placeholder="https://linkedin.com/in/…" /></div>
              <div className="space-y-2"><Label htmlFor="portfolio">Portfolio</Label><Input id="portfolio" type="url" value={profile.portfolio} onChange={(e) => set("portfolio", e.target.value)} placeholder="https://…" /></div>
            </div>
          </Panel>
        </div>

        <aside className="space-y-6 xl:sticky xl:top-24 xl:self-start">
          <Panel title="Profile strength">
            <p className="font-display text-4xl font-bold">{completion}%</p>
            <Progress value={completion} className="mt-4" />
            <p className="mt-3 text-sm text-muted-foreground">A complete profile helps employers assess your application faster.</p>
          </Panel>
          <Panel title="Résumé">
            {profile.resumeName ? <p className="break-words text-sm font-semibold">{profile.resumeName}</p> : <p className="text-sm text-muted-foreground">No résumé uploaded yet.</p>}
            <p className="mt-2 text-xs text-muted-foreground">PDF, DOC or DOCX, up to 5 MB. Your file is private and shared only when you apply.</p>
            <input ref={fileInput} type="file" accept=".pdf,.doc,.docx" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; if (file) upload.mutate(file); }} />
            <Button variant="outline" className="mt-4 w-full" onClick={() => fileInput.current?.click()} disabled={upload.isPending}><Upload />{upload.isPending ? "Uploading…" : profile.resumeName ? "Replace résumé" : "Upload résumé"}</Button>
            {profile.resumeUrl && <Button variant="ghost" className="mt-2 w-full" onClick={openResume}><Download />View current résumé</Button>}
          </Panel>
        </aside>
      </div>
    </div>
  );
}

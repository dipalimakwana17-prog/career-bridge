import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CompanyLogo, PageHeader, Panel } from "@/components/portal/bits";
import { companyService } from "@/lib/api/services";
import type { Company } from "@/lib/api/types";

export const Route = createFileRoute("/recruiter/company")({
  head: () => ({ meta: [
    { title: "Company profile — Hirely" },
    { name: "description", content: "Manage your company details and private logo." },
    { property: "og:title", content: "Company profile — Hirely" },
    { property: "og:description", content: "Manage your company details and private logo." },
  ] }),
  component: CompanyProfile,
});

function CompanyProfile() {
  const queryClient = useQueryClient();
  const fileInput = useRef<HTMLInputElement>(null);
  const { data } = useQuery({ queryKey: ["company"], queryFn: companyService.mine });
  const [company, setCompany] = useState<Company | null>(null);
  useEffect(() => { if (data) setCompany(data); }, [data]);

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["company"] }),
      queryClient.invalidateQueries({ queryKey: ["companies"] }),
      queryClient.invalidateQueries({ queryKey: ["recruiter-jobs"] }),
    ]);
  };
  const save = useMutation({
    mutationFn: (body: Company) => companyService.update(body),
    onSuccess: async (updated) => { setCompany(updated); toast.success("Company profile saved"); await refresh(); },
    onError: (error: Error) => toast.error(error.message),
  });
  const upload = useMutation({
    mutationFn: companyService.uploadLogo,
    onSuccess: async (updated) => { setCompany(updated); toast.success("Company logo uploaded"); await refresh(); if (fileInput.current) fileInput.current.value = ""; },
    onError: (error: Error) => toast.error(error.message),
  });

  if (!company) return <div><PageHeader title="Company profile" /><Panel><p className="text-sm text-muted-foreground">Loading your company…</p></Panel></div>;
  const set = <K extends keyof Company>(key: K, value: Company[K]) => setCompany((current) => current ? { ...current, [key]: value } : current);
  const submit = (event: FormEvent) => { event.preventDefault(); save.mutate(company); };

  return (
    <div>
      <PageHeader title="Company profile" subtitle="Keep your company information accurate for candidates." />
      <div className="grid max-w-5xl gap-6 lg:grid-cols-[280px_1fr]">
        <Panel title="Company logo">
          <div className="flex flex-col items-center text-center">
            <CompanyLogo company={company} size="lg" />
            <p className="mt-4 text-xs text-muted-foreground">PNG, JPG or other image format, up to 2 MB. Logos use secure temporary links.</p>
            <input ref={fileInput} type="file" accept="image/*" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; if (file) upload.mutate(file); }} />
            <Button variant="outline" className="mt-4" onClick={() => fileInput.current?.click()} disabled={upload.isPending}><Upload />{upload.isPending ? "Uploading…" : "Upload logo"}</Button>
          </div>
        </Panel>
        <Panel title="Company details">
          <form onSubmit={submit} className="grid gap-5 md:grid-cols-2">
            <div className="space-y-2 md:col-span-2"><Label htmlFor="company-name">Company name</Label><Input id="company-name" value={company.name} onChange={(e) => set("name", e.target.value)} required /></div>
            <div className="space-y-2"><Label htmlFor="company-industry">Industry</Label><Input id="company-industry" value={company.industry} onChange={(e) => set("industry", e.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="company-size">Company size</Label><Input id="company-size" value={company.size} onChange={(e) => set("size", e.target.value)} placeholder="51–200 employees" /></div>
            <div className="space-y-2"><Label htmlFor="company-location">Location</Label><Input id="company-location" value={company.location} onChange={(e) => set("location", e.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="company-website">Website</Label><Input id="company-website" type="url" value={company.website} onChange={(e) => set("website", e.target.value)} placeholder="https://…" /></div>
            <div className="space-y-2 md:col-span-2"><Label htmlFor="company-description">Description</Label><Textarea id="company-description" rows={6} value={company.description} onChange={(e) => set("description", e.target.value)} /></div>
            <Button className="justify-self-start" disabled={save.isPending}>{save.isPending ? "Saving…" : "Save company"}</Button>
          </form>
        </Panel>
      </div>
    </div>
  );
}

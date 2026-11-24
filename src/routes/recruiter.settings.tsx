import { createFileRoute } from "@tanstack/react-router";
import { AccountSettings } from "@/components/portal/AccountSettings";
import { PageHeader } from "@/components/portal/bits";

export const Route = createFileRoute("/recruiter/settings")({
  head: () => ({ meta: [
    { title: "Employer settings — Hirely" },
    { name: "description", content: "Manage your employer account details and password." },
    { property: "og:title", content: "Employer settings — Hirely" },
    { property: "og:description", content: "Manage your employer account details and password." },
  ] }),
  component: RecruiterSettings,
});

function RecruiterSettings() {
  return <div><PageHeader title="Settings" subtitle="Manage your employer account and sign-in security." /><AccountSettings /></div>;
}

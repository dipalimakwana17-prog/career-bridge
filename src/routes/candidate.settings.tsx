import { createFileRoute } from "@tanstack/react-router";
import { AccountSettings } from "@/components/portal/AccountSettings";
import { PageHeader } from "@/components/portal/bits";

export const Route = createFileRoute("/candidate/settings")({
  head: () => ({ meta: [
    { title: "Job seeker settings — Hirely" },
    { name: "description", content: "Manage your Hirely account details and password." },
    { property: "og:title", content: "Job seeker settings — Hirely" },
    { property: "og:description", content: "Manage your Hirely account details and password." },
  ] }),
  component: CandidateSettings,
});

function CandidateSettings() {
  return <div><PageHeader title="Settings" subtitle="Manage your account and sign-in security." /><AccountSettings /></div>;
}

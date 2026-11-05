import { createFileRoute } from "@tanstack/react-router";
import { DashboardShell } from "@/components/portal/DashboardShell";
export const Route = createFileRoute("/candidate")({
  ssr: false,
  head: () => ({ meta: [{ title: "Dashboard — Hirely" }, { name: "description", content: "Your Hirely dashboard." }, { property: "og:title", content: "Dashboard — Hirely" }, { property: "og:description", content: "Your Hirely dashboard." }] }),
  component: () => <DashboardShell role="candidate" />,
});

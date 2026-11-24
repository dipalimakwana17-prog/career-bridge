import { createFileRoute } from "@tanstack/react-router";
import { JobForm } from "@/components/portal/JobForm";
import { PageHeader } from "@/components/portal/bits";

export const Route = createFileRoute("/recruiter/post-job")({
  head: () => ({ meta: [
    { title: "Post a job — Hirely" },
    { name: "description", content: "Publish a detailed job opening and start receiving applications." },
    { property: "og:title", content: "Post a job — Hirely" },
    { property: "og:description", content: "Publish a detailed job opening and start receiving applications." },
  ] }),
  component: PostJob,
});

function PostJob() {
  return <div><PageHeader title="Post a new job" subtitle="Describe the role, requirements and employment details." /><JobForm /></div>;
}

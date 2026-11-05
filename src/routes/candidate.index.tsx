import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, Empty } from "@/components/portal/bits";
export const Route = createFileRoute("/candidate/")({
  component: () => (<div><PageHeader title="Overview" /><Empty text="This dashboard is coming next." /></div>),
});

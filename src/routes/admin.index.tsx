import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Briefcase, Building2, FileText, UserCheck, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Empty, PageHeader, Panel, StatCard } from "@/components/portal/bits";
import { adminService } from "@/lib/api/services";

export const Route = createFileRoute("/admin/")({
  head: () => ({ meta: [
    { title: "Admin overview — Hirely" },
    { name: "description", content: "Review platform metrics and registered Hirely accounts." },
    { property: "og:title", content: "Admin overview — Hirely" },
    { property: "og:description", content: "Review platform metrics and registered Hirely accounts." },
  ] }),
  component: AdminOverview,
});

function AdminOverview() {
  const { data: stats } = useQuery({ queryKey: ["admin-stats"], queryFn: adminService.stats });
  const { data: users = [], isLoading } = useQuery({ queryKey: ["admin-users"], queryFn: adminService.users });
  return (
    <div>
      <PageHeader title="Platform overview" subtitle="Monitor account, company, job and application activity." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Users" value={stats?.users ?? 0} icon={Users} hint={`${stats?.candidates ?? 0} job seekers`} />
        <StatCard label="Employers" value={stats?.recruiters ?? 0} icon={UserCheck} hint="Verified employer roles" i={1} />
        <StatCard label="Companies" value={stats?.companies ?? 0} icon={Building2} hint="Registered companies" i={2} />
        <StatCard label="Jobs" value={stats?.jobs ?? 0} icon={Briefcase} hint="All job postings" i={3} />
        <StatCard label="Applications" value={stats?.applications ?? 0} icon={FileText} hint="All candidate applications" i={4} />
      </div>
      <Panel title="Registered users" className="mt-6">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Email</TableHead><TableHead>Role</TableHead></TableRow></TableHeader>
            <TableBody>{users.map((user) => <TableRow key={user.id}><TableCell className="font-semibold">{user.name}</TableCell><TableCell>{user.email}</TableCell><TableCell><Badge variant="secondary">{user.role === "candidate" ? "Job seeker" : user.role === "recruiter" ? "Employer" : "Admin"}</Badge></TableCell></TableRow>)}</TableBody>
          </Table>
        </div>
        {!isLoading && users.length === 0 && <Empty text="No registered users found." />}
      </Panel>
    </div>
  );
}

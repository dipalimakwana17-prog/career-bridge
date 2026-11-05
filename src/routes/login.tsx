import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AuthLayout } from "@/components/portal/AuthLayout";
import { authService } from "@/lib/api/services";
import { dashboardPath, useAuth } from "@/hooks/use-auth";
import type { Role } from "@/lib/api/types";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign in — Hirely" },
      { name: "description", content: "Sign in to Hirely as a job seeker, employer or admin." },
      { property: "og:title", content: "Sign in — Hirely" },
      { property: "og:description", content: "Sign in to Hirely as a job seeker, employer or admin." },
    ],
  }),
  component: Login,
});

const schema = z.object({
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(6, "At least 6 characters"),
});

const DEMO: Record<Role, string> = { candidate: "candidate@demo.com", recruiter: "recruiter@demo.com", admin: "admin@demo.com" };

function Login() {
  const [role, setRole] = useState<Role>("candidate");
  const { setSession } = useAuth();
  const navigate = useNavigate();
  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { email: DEMO.candidate, password: "demo1234" } });

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const { token, user } = await authService.login({ ...values, role });
      setSession(token, user);
      toast.success(`Welcome back, ${user.name.split(" ")[0]}`);
      navigate({ to: dashboardPath(user.role) });
    } catch (e) {
      toast.error((e as Error).message);
    }
  });

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to continue to your dashboard.">
      <Tabs value={role} onValueChange={(v) => { setRole(v as Role); form.setValue("email", DEMO[v as Role]); }}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="candidate">Job seeker</TabsTrigger>
          <TabsTrigger value="recruiter">Employer</TabsTrigger>
          <TabsTrigger value="admin">Admin</TabsTrigger>
        </TabsList>
      </Tabs>
      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" {...form.register("email")} />
          {form.formState.errors.email && <p className="text-sm text-destructive">{form.formState.errors.email.message}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input id="password" type="password" {...form.register("password")} />
          {form.formState.errors.password && <p className="text-sm text-destructive">{form.formState.errors.password.message}</p>}
        </div>
        <Button type="submit" className="w-full" size="lg" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? "Signing in…" : "Sign in"}
        </Button>
        <p className="rounded-lg bg-secondary p-3 text-xs text-secondary-foreground">Demo accounts are pre-filled — any password of 6+ characters works.</p>
        <p className="text-center text-sm text-muted-foreground">New here? <Link to="/register" className="font-semibold text-primary">Create an account</Link></p>
      </form>
    </AuthLayout>
  );
}

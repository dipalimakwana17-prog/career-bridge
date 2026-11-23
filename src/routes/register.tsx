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

export const Route = createFileRoute("/register")({
  validateSearch: (s: Record<string, unknown>): { role?: "candidate" | "recruiter" } => ({
    role: s.role === "recruiter" ? "recruiter" : s.role === "candidate" ? "candidate" : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Create an account — Hirely" },
      { name: "description", content: "Join Hirely to find jobs or hire talent." },
      { property: "og:title", content: "Create an account — Hirely" },
      { property: "og:description", content: "Join Hirely to find jobs or hire talent." },
    ],
  }),
  component: Register,
});

const schema = z
  .object({
    name: z.string().trim().min(2, "Enter your name").max(80),
    companyName: z.string().trim().max(120).optional(),
    email: z.string().trim().email("Enter a valid email"),
    password: z.string().min(8, "At least 8 characters"),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { message: "Passwords don't match", path: ["confirm"] });

function Register() {
  const search = Route.useSearch();
  const [role, setRole] = useState<"candidate" | "recruiter">(search.role ?? "candidate");
  const [registered, setRegistered] = useState(false);
  const { setSession } = useAuth();
  const navigate = useNavigate();
  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });
  const e = form.formState.errors;

  const onSubmit = form.handleSubmit(async (v) => {
    if (role === "recruiter" && !v.companyName?.trim()) {
      form.setError("companyName", { message: "Enter your company name" });
      return;
    }
    try {
      const { token, user, requiresConfirmation } = await authService.register({ name: v.name, email: v.email, password: v.password, role, companyName: v.companyName });
      if (requiresConfirmation) {
        setRegistered(true);
        toast.success("Check your email to confirm your account");
        return;
      }
      setSession(token, user);
      toast.success("Account created");
      navigate({ to: dashboardPath(user.role) });
    } catch (err) {
      toast.error((err as Error).message);
    }
  });

  if (registered) {
    return (
      <AuthLayout title="Confirm your email" subtitle="Your account has been created.">
        <div className="space-y-5 text-center">
          <p className="text-sm text-muted-foreground">Open the confirmation link sent to your email, then return here to sign in.</p>
          <Button asChild className="w-full" size="lg"><Link to="/login">Go to sign in</Link></Button>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Create your account" subtitle="It takes less than a minute.">
      <Tabs value={role} onValueChange={(v) => setRole(v as typeof role)}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="candidate">I'm looking for work</TabsTrigger>
          <TabsTrigger value="recruiter">I'm hiring</TabsTrigger>
        </TabsList>
      </Tabs>
      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        {role === "recruiter" && (
          <div className="space-y-2">
            <Label htmlFor="companyName">Company name</Label>
            <Input id="companyName" type="text" {...form.register("companyName")} />
            {e.companyName && <p className="text-sm text-destructive">{e.companyName.message}</p>}
          </div>
        )}
        {([
          ["name", role === "recruiter" ? "Your name" : "Full name", "text"],
          ["email", role === "recruiter" ? "Work email" : "Email", "email"],
          ["password", "Password", "password"],
          ["confirm", "Confirm password", "password"],
        ] as const).map(([k, label, type]) => (
          <div key={k} className="space-y-2">
            <Label htmlFor={k}>{label}</Label>
            <Input id={k} type={type} {...form.register(k)} />
            {e[k] && <p className="text-sm text-destructive">{e[k]?.message}</p>}
          </div>
        ))}
        <Button type="submit" className="w-full" size="lg" disabled={form.formState.isSubmitting}>Create account</Button>
        <p className="text-center text-sm text-muted-foreground">Already have an account? <Link to="/login" className="font-semibold text-primary">Sign in</Link></p>
      </form>
    </AuthLayout>
  );
}

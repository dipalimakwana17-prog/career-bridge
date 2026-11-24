import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Panel } from "./bits";
import { authService } from "@/lib/api/services";
import { useAuth } from "@/hooks/use-auth";

export function AccountSettings() {
  const { user } = useAuth();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");

  const changePassword = useMutation({
    mutationFn: () => {
      if (next.length < 8) throw new Error("Your new password must be at least 8 characters.");
      if (next !== confirm) throw new Error("The new passwords do not match.");
      return authService.changePassword({ current, next });
    },
    onSuccess: () => {
      setCurrent("");
      setNext("");
      setConfirm("");
      toast.success("Password updated");
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    changePassword.mutate();
  };

  return (
    <div className="grid max-w-4xl gap-6">
      <Panel title="Account details">
        <dl className="grid gap-4 text-sm sm:grid-cols-2">
          <div><dt className="text-muted-foreground">Name</dt><dd className="mt-1 font-semibold">{user?.name}</dd></div>
          <div><dt className="text-muted-foreground">Email</dt><dd className="mt-1 font-semibold">{user?.email}</dd></div>
          <div><dt className="text-muted-foreground">Account type</dt><dd className="mt-1 font-semibold capitalize">{user?.role === "candidate" ? "Job seeker" : user?.role === "recruiter" ? "Employer" : "Admin"}</dd></div>
        </dl>
      </Panel>
      <Panel title="Change password">
        <form onSubmit={submit} className="grid max-w-lg gap-4">
          <div className="space-y-2">
            <Label htmlFor="current-password">Current password</Label>
            <Input id="current-password" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="new-password">New password</Label>
            <Input id="new-password" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} minLength={8} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirm-password">Confirm new password</Label>
            <Input id="confirm-password" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} minLength={8} required />
          </div>
          <Button className="justify-self-start" disabled={changePassword.isPending}>{changePassword.isPending ? "Updating…" : "Update password"}</Button>
        </form>
      </Panel>
    </div>
  );
}

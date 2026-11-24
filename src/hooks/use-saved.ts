import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { savedService } from "@/lib/api/services";
import { useAuth } from "./use-auth";

export function useSavedJobs() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const isCandidate = user?.role === "candidate";
  const { data = [] } = useQuery({ queryKey: ["saved"], queryFn: savedService.list, enabled: isCandidate });
  const ids = new Set(data.map((j) => j.id));
  const m = useMutation({
    mutationFn: savedService.toggle,
    onSuccess: (r) => {
      toast.success(r.saved ? "Saved to your wishlist" : "Removed from saved jobs");
      qc.invalidateQueries({ queryKey: ["saved"] });
    },
    onError: (error: Error) => toast.error(error.message),
  });
  return {
    ids,
    toggle: (jobId: string) => {
      if (!isCandidate) {
        toast.info("Sign in as a job seeker to save jobs");
        navigate({ to: "/login" });
        return;
      }
      m.mutate(jobId);
    },
  };
}

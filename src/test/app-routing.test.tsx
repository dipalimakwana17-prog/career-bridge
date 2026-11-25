import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";
import { fromDbStatus, toDbStatus } from "@/lib/api/services";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it.each([
    ["/candidate", "/candidate/"],
    ["/candidate/profile", "/candidate/profile"],
    ["/candidate/applications", "/candidate/applications"],
    ["/candidate/interviews", "/candidate/interviews"],
    ["/candidate/saved", "/candidate/saved"],
    ["/candidate/settings", "/candidate/settings"],
    ["/recruiter", "/recruiter/"],
    ["/recruiter/jobs", "/recruiter/jobs/"],
    ["/recruiter/jobs/67f85097-e364-41c2-8a0c-34fa78d7c311/edit", "/recruiter/jobs/$jobId/edit"],
    ["/recruiter/post-job", "/recruiter/post-job"],
    ["/recruiter/applicants", "/recruiter/applicants"],
    ["/recruiter/company", "/recruiter/company"],
    ["/recruiter/settings", "/recruiter/settings"],
    ["/admin", "/admin/"],
  ])("matches %s to its dedicated page", (path, expectedRouteId) => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    const matches = router.matchRoutes(path);
    expect(matches.at(-1)?.routeId).toBe(expectedRouteId);
  });
});

describe("application status mapping", () => {
  it("maps Cloud statuses to the labels used by the existing interface", () => {
    expect(fromDbStatus("Pending")).toBe("Applied");
    expect(fromDbStatus("Reviewed")).toBe("Under Review");
    expect(fromDbStatus("Accepted")).toBe("Selected");
    expect(fromDbStatus("Interview Scheduled")).toBe("Interview Scheduled");
  });

  it("maps employer updates back to allowed Cloud statuses", () => {
    expect(toDbStatus("Under Review")).toBe("Reviewed");
    expect(toDbStatus("Selected")).toBe("Accepted");
    expect(toDbStatus("Shortlisted")).toBe("Shortlisted");
    expect(toDbStatus("Rejected")).toBe("Rejected");
    expect(toDbStatus("Interview Scheduled")).toBe("Interview Scheduled");
  });
});

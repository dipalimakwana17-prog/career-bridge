import type { AxiosAdapter, AxiosResponse, InternalAxiosRequestConfig } from "axios";
import { MOCK_LATENCY_MS } from "../config";
import type { Application, Interview, Job, JobFilters, Role, User } from "../types";
import * as db from "./data";

type Ctx = { params: Record<string, string>; query: Record<string, any>; body: any; user: User | null };
type Handler = (ctx: Ctx) => unknown;

class MockError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

const currentUser = (config: InternalAxiosRequestConfig): User | null => {
  const auth = String(config.headers?.Authorization ?? "");
  const id = auth.replace("Bearer mock-", "");
  return db.users.find((u) => u.id === id) ?? null;
};
const need = (u: User | null, role?: Role) => {
  if (!u) throw new MockError(401, "Please sign in");
  if (role && u.role !== role) throw new MockError(403, "Not allowed");
  return u;
};

const routes: Array<[string, string, Handler]> = [];
const on = (method: string, path: string, h: Handler) => routes.push([method, path, h]);

// ---------- auth ----------
on("post", "/auth/login", ({ body }) => {
  let user = db.users.find((u) => u.email === body.email);
  if (!user) {
    user = db.users.find((u) => u.role === body.role)!;
  }
  if (!body.password || body.password.length < 6) throw new MockError(400, "Invalid credentials");
  return { token: `mock-${user.id}`, user };
});
on("post", "/auth/register", ({ body }) => {
  if (db.users.some((u) => u.email === body.email)) throw new MockError(409, "Email already registered");
  const user: User = { id: `u${Date.now()}`, name: body.name, email: body.email, role: body.role, companyId: body.role === "recruiter" ? "c1" : undefined };
  db.users.push(user);
  return { token: `mock-${user.id}`, user };
});
on("post", "/auth/change-password", ({ body, user }) => {
  need(user);
  if (!body.current) throw new MockError(400, "Current password required");
  return { ok: true };
});
on("post", "/auth/deactivate", ({ user }) => { need(user); return { ok: true }; });

// ---------- jobs ----------
on("get", "/jobs", ({ query }) => {
  const f = query as JobFilters;
  let list = db.jobs.filter((j) => j.status === "active");
  const q = f.q?.toLowerCase().trim();
  if (q) list = list.filter((j) => [j.title, j.company.name, ...j.skills].join(" ").toLowerCase().includes(q));
  if (f.location) list = list.filter((j) => j.location.toLowerCase().includes(String(f.location).toLowerCase()));
  if (f.type) list = list.filter((j) => j.type === f.type);
  if (f.workMode) list = list.filter((j) => j.workMode === f.workMode);
  if (f.experience) list = list.filter((j) => j.experience === f.experience);
  if (f.industry) list = list.filter((j) => j.industry === f.industry);
  if (f.companyId) list = list.filter((j) => j.companyId === f.companyId);
  if (f.minSalary) list = list.filter((j) => j.salaryMax >= Number(f.minSalary));
  const page = Number(f.page ?? 1);
  const pageSize = Number(f.pageSize ?? 8);
  return { items: list.slice((page - 1) * pageSize, page * pageSize), total: list.length, page, pageSize };
});
on("get", "/jobs/:id", ({ params }) => {
  const job = db.jobs.find((j) => j.id === params.id);
  if (!job) throw new MockError(404, "Job not found");
  db.recentlyViewed.splice(0, db.recentlyViewed.length, job.id, ...db.recentlyViewed.filter((x) => x !== job.id).slice(0, 4));
  return { ...job, saved: db.savedJobIds.has(job.id) };
});
on("get", "/recruiter/jobs", ({ user }) => {
  const u = need(user, "recruiter");
  return db.jobs.filter((j) => j.companyId === u.companyId);
});
on("post", "/jobs", ({ body, user }) => {
  const u = need(user, "recruiter");
  const company = db.companies.find((c) => c.id === u.companyId)!;
  const job: Job = { ...body, id: `j${Date.now()}`, companyId: company.id, company, industry: company.industry, postedAt: new Date().toISOString(), status: "active", applicants: 0 };
  db.jobs.unshift(job);
  return job;
});
on("patch", "/jobs/:id", ({ params, body, user }) => {
  need(user, "recruiter");
  const job = db.jobs.find((j) => j.id === params.id);
  if (!job) throw new MockError(404, "Job not found");
  Object.assign(job, body);
  return job;
});
on("delete", "/jobs/:id", ({ params, user }) => {
  need(user, "recruiter");
  const i = db.jobs.findIndex((j) => j.id === params.id);
  if (i >= 0) db.jobs.splice(i, 1);
  return { ok: true };
});

// ---------- applications ----------
on("get", "/candidate/applications", ({ user }) => {
  const u = need(user);
  return db.applications.filter((a) => a.candidateId === u.id);
});
on("post", "/applications", ({ body, user }) => {
  const u = need(user, "candidate");
  if (db.applications.some((a) => a.jobId === body.jobId && a.candidateId === u.id && a.status !== "Withdrawn"))
    throw new MockError(409, "You already applied to this job");
  const job = db.jobs.find((j) => j.id === body.jobId)!;
  const app: Application = { id: `a${Date.now()}`, jobId: job.id, job, candidateId: u.id, candidateName: u.name, candidateEmail: u.email, candidateHeadline: db.profile.headline, candidateSkills: db.profile.technicalSkills, status: "Applied", appliedAt: new Date().toISOString(), resumeUrl: "#" };
  db.applications.unshift(app);
  job.applicants += 1;
  return app;
});
on("post", "/applications/:id/withdraw", ({ params, user }) => {
  need(user);
  const a = db.applications.find((x) => x.id === params.id);
  if (!a) throw new MockError(404, "Not found");
  a.status = "Withdrawn";
  return a;
});
on("get", "/recruiter/applications", ({ query, user }) => {
  const u = need(user, "recruiter");
  return db.applications.filter((a) => a.job.companyId === u.companyId && (!query.jobId || a.jobId === query.jobId));
});
on("patch", "/applications/:id/status", ({ params, body, user }) => {
  need(user, "recruiter");
  const a = db.applications.find((x) => x.id === params.id);
  if (!a) throw new MockError(404, "Not found");
  a.status = body.status;
  return a;
});
on("post", "/applications/:id/interview", ({ params, body, user }) => {
  need(user, "recruiter");
  const a = db.applications.find((x) => x.id === params.id);
  if (!a) throw new MockError(404, "Not found");
  a.status = "Interview Scheduled";
  a.interviewAt = body.at;
  return a;
});

// ---------- saved ----------
on("get", "/candidate/saved", ({ user }) => { need(user); return db.jobs.filter((j) => db.savedJobIds.has(j.id)); });
on("post", "/candidate/saved/:id", ({ params, user }) => {
  need(user);
  if (db.savedJobIds.has(params.id)) { db.savedJobIds.delete(params.id); return { saved: false }; }
  db.savedJobIds.add(params.id);
  return { saved: true };
});

// ---------- profile / company ----------
on("get", "/candidate/profile", ({ user }) => { need(user); return db.profile; });
on("put", "/candidate/profile", ({ body, user }) => { need(user); Object.assign(db.profile, body); return db.profile; });
on("post", "/candidate/profile/resume", ({ body, user }) => { need(user); db.profile.resumeName = body.fileName; return db.profile; });
on("get", "/recruiter/company", ({ user }) => { const u = need(user, "recruiter"); return db.companies.find((c) => c.id === u.companyId); });
on("put", "/recruiter/company", ({ body, user }) => {
  const u = need(user, "recruiter");
  const c = db.companies.find((x) => x.id === u.companyId)!;
  Object.assign(c, body);
  return c;
});
on("get", "/companies", () => db.companies);

// ---------- interviews / notifications ----------
on("get", "/interviews", ({ user }) => {
  const u = need(user);
  const list = db.applications.filter((a) => a.status === "Interview Scheduled" && a.interviewAt && (u.role === "candidate" ? a.candidateId === u.id : a.job.companyId === u.companyId));
  return list.map<Interview>((a) => ({ id: `i-${a.id}`, applicationId: a.id, jobTitle: a.job.title, company: a.job.company.name, candidateName: a.candidateName, at: a.interviewAt!, mode: "Video" }));
});
on("get", "/notifications", ({ user }) => { need(user); return db.notifications; });
on("post", "/notifications/read-all", ({ user }) => { need(user); db.notifications.forEach((n) => (n.read = true)); return { ok: true }; });
on("post", "/notifications", ({ user }) => { need(user, "recruiter"); return { ok: true }; });

// ---------- admin ----------
on("get", "/admin/stats", ({ user }) => {
  need(user, "admin");
  return { users: db.users.length, candidates: db.users.filter((u) => u.role === "candidate").length, recruiters: db.users.filter((u) => u.role === "recruiter").length, jobs: db.jobs.length, applications: db.applications.length, companies: db.companies.length };
});
on("get", "/admin/users", ({ user }) => { need(user, "admin"); return db.users; });

// ---------- matcher ----------
function match(pattern: string, path: string) {
  const a = pattern.split("/").filter(Boolean);
  const b = path.split("/").filter(Boolean);
  if (a.length !== b.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < a.length; i++) {
    if (a[i].startsWith(":")) params[a[i].slice(1)] = decodeURIComponent(b[i]);
    else if (a[i] !== b[i]) return null;
  }
  return params;
}

export const mockAdapter: AxiosAdapter = async (config) => {
  await new Promise((r) => setTimeout(r, MOCK_LATENCY_MS));
  const method = (config.method ?? "get").toLowerCase();
  const path = (config.url ?? "").split("?")[0];
  const body = typeof config.data === "string" ? JSON.parse(config.data || "{}") : config.data ?? {};
  const respond = (status: number, data: unknown): AxiosResponse => ({ data, status, statusText: String(status), headers: {}, config });

  for (const [m, pattern, handler] of routes) {
    if (m !== method) continue;
    const params = match(pattern, path);
    if (!params) continue;
    try {
      const data = handler({ params, query: config.params ?? {}, body, user: currentUser(config) });
      return respond(200, structuredClone(data));
    } catch (e) {
      const err = e as MockError;
      const res = respond(err.status ?? 500, { message: err.message });
      return Promise.reject(Object.assign(new Error(err.message), { response: res, isAxiosError: true }));
    }
  }
  return Promise.reject(Object.assign(new Error(`No mock for ${method.toUpperCase()} ${path}`), { response: respond(404, { message: `No mock for ${path}` }) }));
};

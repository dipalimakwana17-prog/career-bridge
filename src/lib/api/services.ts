import { api } from "./client";
import { ENDPOINTS } from "./config";
import type {
  Application,
  ApplicationStatus,
  CandidateProfile,
  Company,
  Interview,
  Job,
  JobFilters,
  JobInput,
  Notification,
  Paginated,
  Role,
  User,
} from "./types";

const d = <T>(p: Promise<{ data: T }>) => p.then((r) => r.data);

export const authService = {
  login: (body: { email: string; password: string; role: Role }) =>
    d<{ token: string; user: User }>(api.post(ENDPOINTS.auth.login, body)),
  register: (body: { name: string; email: string; password: string; role: Role }) =>
    d<{ token: string; user: User }>(api.post(ENDPOINTS.auth.register, body)),
  changePassword: (body: { current: string; next: string }) =>
    d<{ ok: true }>(api.post(ENDPOINTS.auth.changePassword, body)),
  deactivate: () => d<{ ok: true }>(api.post(ENDPOINTS.auth.deactivate)),
};

export const jobService = {
  list: (filters: JobFilters) => d<Paginated<Job>>(api.get(ENDPOINTS.jobs.list, { params: filters })),
  get: (id: string) => d<Job>(api.get(ENDPOINTS.jobs.detail(id))),
  mine: () => d<Job[]>(api.get(ENDPOINTS.jobs.mine)),
  create: (body: JobInput) => d<Job>(api.post(ENDPOINTS.jobs.create, body)),
  update: (id: string, body: Partial<Job>) => d<Job>(api.patch(ENDPOINTS.jobs.update(id), body)),
  remove: (id: string) => d<{ ok: true }>(api.delete(ENDPOINTS.jobs.remove(id))),
};

export const applicationService = {
  mine: () => d<Application[]>(api.get(ENDPOINTS.applications.mine)),
  apply: (jobId: string) => d<Application>(api.post(ENDPOINTS.applications.apply, { jobId })),
  withdraw: (id: string) => d<Application>(api.post(ENDPOINTS.applications.withdraw(id))),
  forRecruiter: (jobId?: string) =>
    d<Application[]>(api.get(ENDPOINTS.applications.forRecruiter, { params: { jobId } })),
  updateStatus: (id: string, status: ApplicationStatus) =>
    d<Application>(api.patch(ENDPOINTS.applications.updateStatus(id), { status })),
  scheduleInterview: (id: string, body: { at: string; mode: Interview["mode"] }) =>
    d<Application>(api.post(ENDPOINTS.applications.scheduleInterview(id), body)),
};

export const savedService = {
  list: () => d<Job[]>(api.get(ENDPOINTS.saved.list)),
  toggle: (jobId: string) => d<{ saved: boolean }>(api.post(ENDPOINTS.saved.toggle(jobId))),
};

export const profileService = {
  get: () => d<CandidateProfile>(api.get(ENDPOINTS.profile.me)),
  update: (body: Partial<CandidateProfile>) => d<CandidateProfile>(api.put(ENDPOINTS.profile.me, body)),
  uploadResume: (fileName: string) =>
    d<CandidateProfile>(api.post(ENDPOINTS.profile.resume, { fileName })),
};

export const companyService = {
  mine: () => d<Company>(api.get(ENDPOINTS.company.mine)),
  update: (body: Partial<Company>) => d<Company>(api.put(ENDPOINTS.company.mine, body)),
  list: () => d<Company[]>(api.get(ENDPOINTS.company.list)),
};

export const interviewService = {
  list: () => d<Interview[]>(api.get(ENDPOINTS.interviews.list)),
};

export const notificationService = {
  list: () => d<Notification[]>(api.get(ENDPOINTS.notifications.list)),
  readAll: () => d<{ ok: true }>(api.post(ENDPOINTS.notifications.readAll)),
  send: (body: { candidateId: string; title: string; body: string }) =>
    d<{ ok: true }>(api.post(ENDPOINTS.notifications.send, body)),
};

export const adminService = {
  stats: () =>
    d<{ users: number; candidates: number; recruiters: number; jobs: number; applications: number; companies: number }>(
      api.get(ENDPOINTS.admin.stats),
    ),
  users: () => d<User[]>(api.get(ENDPOINTS.admin.users)),
};

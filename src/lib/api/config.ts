/**
 * Central API configuration.
 * To switch to your real backend:
 *   1. Set VITE_API_BASE_URL in your environment (e.g. https://api.example.com)
 *   2. Set VITE_USE_MOCK_API=false
 * Every component talks to the services in ./services.ts, which call the
 * endpoint paths below. Your backend only needs to implement these routes.
 */
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "/api";
export const USE_MOCK_API = (import.meta.env.VITE_USE_MOCK_API ?? "true") !== "false";
export const MOCK_LATENCY_MS = 350;

export const ENDPOINTS = {
  auth: {
    login: "/auth/login",
    register: "/auth/register",
    me: "/auth/me",
    changePassword: "/auth/change-password",
    deactivate: "/auth/deactivate",
  },
  jobs: {
    list: "/jobs",
    detail: (id: string) => `/jobs/${id}`,
    create: "/jobs",
    update: (id: string) => `/jobs/${id}`,
    remove: (id: string) => `/jobs/${id}`,
    mine: "/recruiter/jobs",
  },
  applications: {
    mine: "/candidate/applications",
    apply: "/applications",
    withdraw: (id: string) => `/applications/${id}/withdraw`,
    forRecruiter: "/recruiter/applications",
    updateStatus: (id: string) => `/applications/${id}/status`,
    scheduleInterview: (id: string) => `/applications/${id}/interview`,
  },
  saved: {
    list: "/candidate/saved",
    toggle: (jobId: string) => `/candidate/saved/${jobId}`,
  },
  profile: { me: "/candidate/profile", resume: "/candidate/profile/resume" },
  company: { mine: "/recruiter/company", list: "/companies" },
  interviews: { list: "/interviews" },
  notifications: { list: "/notifications", readAll: "/notifications/read-all", send: "/notifications" },
  admin: { stats: "/admin/stats", users: "/admin/users" },
} as const;

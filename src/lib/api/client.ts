import axios from "axios";
import { API_BASE_URL, USE_MOCK_API } from "./config";
import { mockAdapter } from "./mock/adapter";

export const TOKEN_KEY = "jobs_portal_token";

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { "Content-Type": "application/json" },
  ...(USE_MOCK_API ? { adapter: mockAdapter } : {}),
});

api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (error) => {
    const message = error?.response?.data?.message ?? error.message ?? "Request failed";
    return Promise.reject(new Error(message));
  },
);

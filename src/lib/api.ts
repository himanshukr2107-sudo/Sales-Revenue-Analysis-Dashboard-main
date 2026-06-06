import axios from "axios";
import { auth } from "./auth";

export const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000" });
api.interceptors.request.use((config) => {
  if (auth.token) config.headers.Authorization = `Bearer ${auth.token}`;
  return config;
});
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !String(error.config?.url ?? "").includes("/auth/login")) {
      auth.clear();
    }
    return Promise.reject(error);
  }
);

export function apiErrorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError(error)) {
    return String(error.response?.data?.error || error.message || fallback);
  }
  return fallback;
}

export type Filters = { month?: string; year?: string; product?: string; category?: string; minRevenue?: string; maxRevenue?: string };
export const qs = (f: Filters) => new URLSearchParams(Object.entries(f).filter(([, v]) => v) as string[][]).toString();

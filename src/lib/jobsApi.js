import { API_BASE } from "../config";

// Local development talks to your local backend (port 8081); production uses config.js.
export const JOBS_BASE = import.meta.env.DEV ? "http://localhost:8081" : API_BASE;
export const loggedIn = () => !!localStorage.getItem("token");

const qs = (o = {}) =>
  new URLSearchParams(Object.entries(o).filter(([, v]) => v !== "" && v != null)).toString();

async function req(path, { method = "GET", body, authed = false } = {}) {
  const headers = {};
  if (body) headers["Content-Type"] = "application/json";
  if (authed) headers.Authorization = `Bearer ${localStorage.getItem("token")}`;
  const r = await fetch(JOBS_BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  return r.json();
}

export const jobsApi = {
  // public
  list: (p) => req(`/jobs?${qs(p)}`),
  section: (name, p) => req(`/jobs/${name}?${qs(p)}`),
  facets: () => req("/jobs/facets"),
  one: (id) => req(`/jobs/${id}`),
  similar: (id) => req(`/jobs/${id}/similar`),
  // student
  getProfile: () => req("/jobs/profile", { authed: true }),
  saveProfile: (b) => req("/jobs/profile", { method: "PUT", body: b, authed: true }),
  myTracker: (view = "") => req(`/jobs/me/tracker?${qs({ view })}`, { authed: true }),
  track: (id, b) => req(`/jobs/${id}/track`, { method: "PUT", body: b, authed: true }),
  viewed: (id) => req(`/jobs/${id}/viewed`, { method: "POST", authed: true }),
  report: (id, reason) => req(`/jobs/${id}/report`, { method: "POST", body: { reason }, authed: true }),
  // admin
  adminList: (p) => req(`/jobs/admin/list?${qs(p)}`, { authed: true }),
  adminCounts: () => req("/jobs/admin/counts", { authed: true }),
  duplicates: () => req("/jobs/admin/duplicates", { authed: true }),
  create: (b) => req("/jobs", { method: "POST", body: b, authed: true }),
  update: (id, b) => req(`/jobs/${id}`, { method: "PUT", body: b, authed: true }),
  remove: (id) => req(`/jobs/${id}`, { method: "DELETE", authed: true }),
  setStatus: (id, status) => req(`/jobs/${id}/status`, { method: "PUT", body: { status }, authed: true }),
};
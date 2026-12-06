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
  one: (id, p) => req(`/jobs/${id}?${qs(p)}`),
  similar: (id) => req(`/jobs/${id}/similar`),
  // student
  getProfile: () => req("/jobs/profile", { authed: true }),
  saveProfile: (b) => req("/jobs/profile", { method: "PUT", body: b, authed: true }),
  myTracker: (view = "") => req(`/jobs/me/tracker?${qs({ view })}`, { authed: true }),
  track: (id, b) => req(`/jobs/${id}/track`, { method: "PUT", body: b, authed: true }),
  viewed: (id) => req(`/jobs/${id}/viewed`, { method: "POST", authed: true }),
  report: (id, reason) => req(`/jobs/${id}/report`, { method: "POST", body: { reason }, authed: true }),
  // who am I for the Jobs team? -> { role: "admin" | "manager" | null }
  staffMe: () => req("/jobs/staff/me", { authed: true }),
  managers: () => req("/jobs/staff/managers", { authed: true }),
  addManager: (email) => req("/jobs/staff/managers", { method: "POST", body: { email }, authed: true }),
  removeManager: (id) => req(`/jobs/staff/managers/${id}`, { method: "DELETE", authed: true }),
  // visitors
  visitorCount: () => req("/jobs/visitors/count"),
  visitorHit: (vid) => req("/jobs/visitors/hit", { method: "POST", body: { vid } }),
  // admin
  parse: (text) => req("/jobs/admin/parse", { method: "POST", body: { text }, authed: true }),
  bulk: (jobs) => req("/jobs/admin/bulk", { method: "POST", body: { jobs }, authed: true }),
  adminList: (p) => req(`/jobs/admin/list?${qs(p)}`, { authed: true }),
  adminCounts: () => req("/jobs/admin/counts", { authed: true }),
  duplicates: () => req("/jobs/admin/duplicates", { authed: true }),
  create: (b) => req("/jobs", { method: "POST", body: b, authed: true }),
  update: (id, b) => req(`/jobs/${id}`, { method: "PUT", body: b, authed: true }),
  remove: (id) => req(`/jobs/${id}`, { method: "DELETE", authed: true }),
  setStatus: (id, status) => req(`/jobs/${id}/status`, { method: "PUT", body: { status }, authed: true }),
};

// 999 -> "999", 1000 -> "1k", 1150 -> "1.1k", 12300 -> "12.3k", 1200000 -> "1.2M"
export const fmtCount = (n) => {
  n = Number(n) || 0;
  if (n < 1000) return String(n);
  if (n < 1e6) return (Math.floor(n / 100) / 10).toFixed(1).replace(".0", "") + "k";
  return (Math.floor(n / 1e5) / 10).toFixed(1).replace(".0", "") + "M";
};

// Counts each browser once (random id kept in localStorage). Safe to call on every page load.
export async function trackVisitor() {
  try {
    let vid = localStorage.getItem("se_vid");
    if (!vid) {
      vid = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
      localStorage.setItem("se_vid", vid);
    }
    const sent = localStorage.getItem("se_vid_sent") === "1";
    const d = sent ? await jobsApi.visitorCount() : await jobsApi.visitorHit(vid);
    if (!sent && d.success) localStorage.setItem("se_vid_sent", "1");
    return d.success ? d.count : null;
  } catch { return null; }
}
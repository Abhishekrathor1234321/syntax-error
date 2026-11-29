import { API_BASE } from "../config"; // same API_BASE that codingApi.js uses

const json = { "Content-Type": "application/json" };

export const getOpenings = () => fetch(`${API_BASE}/openings`).then((r) => r.json());

export const getSubscriberCount = () => fetch(`${API_BASE}/openings/subscribers/count`).then((r) => r.json());

export const likeOpening = (id, liked) =>
  fetch(`${API_BASE}/openings/${id}/like`, { method: "POST", headers: json, body: JSON.stringify({ liked }) }).then((r) => r.json());

export const subscribePush = (token) =>
  fetch(`${API_BASE}/openings/subscribe`, { method: "POST", headers: json, body: JSON.stringify({ token }) });

export const unsubscribePush = (token) =>
  fetch(`${API_BASE}/openings/subscribe`, { method: "DELETE", headers: json, body: JSON.stringify({ token }) });
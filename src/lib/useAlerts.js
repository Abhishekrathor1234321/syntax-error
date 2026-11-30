import { useState, useEffect, useCallback } from "react";
import { getMessaging, getToken, isSupported, onMessage } from "firebase/messaging";
import { app, VAPID_KEY } from "./firebase";
import { subscribePush, unsubscribePush } from "./openingsApi";

const KEY = "se_fcm_token";

export default function useAlerts() {
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    setOn(!!localStorage.getItem(KEY) && "Notification" in window && Notification.permission === "granted");
  }, []);

  // When the site is open on screen, Firebase does not show a notification by itself, so we show it here
  useEffect(() => {
    let stop = () => {};
    (async () => {
      if (!(await isSupported()) || !("Notification" in window) || Notification.permission !== "granted") return;
      stop = onMessage(getMessaging(app), async (payload) => {
        const reg = await navigator.serviceWorker.getRegistration("/firebase-messaging-sw.js");
        const d = payload.data || payload.notification || {};
        if (reg) {
          reg.showNotification(d.title || "Syntax Error", {
            body: d.body,
            icon: "/syntax-logo.jpeg",
            data: { url: d.url || "https://syntaxerrorr.com/openings" },
          });
        }
      });
    })().catch(() => {});
    return () => stop();
  }, []);

  const turnOn = useCallback(async () => {
    if (!(await isSupported())) return setMsg("This browser does not support notifications.");
    const perm = await Notification.requestPermission();
    if (perm !== "granted") return setMsg("Notifications are blocked. Please allow them in your browser settings.");
    const reg = await navigator.serviceWorker.register("/firebase-messaging-sw.js");
    const token = await getToken(getMessaging(app), { vapidKey: VAPID_KEY, serviceWorkerRegistration: reg });
    const res = await subscribePush(token);
    if (!res.ok) throw new Error(`Could not save your subscription (server ${res.status})`);
    const data = await res.json().catch(() => ({}));
    localStorage.setItem(KEY, token);
    setOn(true);
    if (data.welcome && data.welcome.ok) setMsg("Alerts are on! A confirmation notification was just sent to this device.");
    else if (data.welcome) setMsg(`Alerts saved, but the confirmation notification failed: ${data.welcome.error}`);
    else setMsg("Alerts are on! We will notify you about new openings.");
  }, []);

  const turnOff = useCallback(async () => {
    const token = localStorage.getItem(KEY);
    if (token) await unsubscribePush(token);
    localStorage.removeItem(KEY);
    setOn(false);
    setMsg("Alerts turned off.");
  }, []);

  const toggle = async () => {
    setBusy(true);
    try { on ? await turnOff() : await turnOn(); }
    catch (e) { console.error(e); setMsg(`Something went wrong: ${e.code || e.message}`); }
    setBusy(false);
  };

  return { on, busy, msg, toggle };
}
// Modular imports: more reliable than the legacy `admin.apps` namespace, which can be undefined on Vercel
const { initializeApp, getApps, cert } = require("firebase-admin/app");
const { getMessaging } = require("firebase-admin/messaging");
const PushSubscriber = require("../Models/PushSubscriber");

const SITE_LINK = "https://syntaxerrorr.com/openings";

function initFirebase() {
  if (getApps().length > 0) return true;
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT; // the full service-account JSON (on a single line)
  if (!raw) {
    console.warn("FIREBASE_SERVICE_ACCOUNT missing, skipping push notifications");
    return false;
  }
  const cred = JSON.parse(raw);
  if (typeof cred.private_key !== "string") throw new Error("private_key is missing in FIREBASE_SERVICE_ACCOUNT");
  cred.private_key = cred.private_key.replace(/\\n/g, "\n");
  initializeApp({ credential: cert(cred) });
  return true;
}

// We send "data-only" messages. The service worker (public/firebase-messaging-sw.js) turns them into
// a notification itself, which lets us control the text, the icon and the page that opens on tap.
const buildMessage = ({ title, body, url }) => ({
  data: { title: String(title), body: String(body), url: String(url || SITE_LINK) },
  webpush: { headers: { TTL: "86400", Urgency: "high" } }, // deliver within a day, even if the phone was offline
});

// Sends a push to every subscriber and removes expired tokens from the DB.
// Returns { total, sent, failed, firstError } so the admin can see what happened.
// Errors are tagged with the stage they happened in, to make debugging easy.
async function notifyAll({ title, body, url }) {
  let stage = "starting Firebase";
  try {
    if (!initFirebase()) {
      return { total: 0, sent: 0, failed: 0, error: "FIREBASE_SERVICE_ACCOUNT is missing on the server" };
    }

    stage = "loading subscribers";
    const subs = await PushSubscriber.find().select("token").lean();
    const tokens = subs.map((s) => s.token).filter((t) => typeof t === "string" && t.length > 0);
    let sent = 0, failed = 0, firstError = null;

    for (let i = 0; i < tokens.length; i += 500) {
      stage = "sending";
      const chunk = tokens.slice(i, i + 500);
      const res = await getMessaging().sendEachForMulticast({ tokens: chunk, ...buildMessage({ title, body, url }) });
      sent += res.successCount;
      failed += res.failureCount;
      if (!firstError) {
        const bad = res.responses.find((r) => r.error);
        if (bad) firstError = bad.error.code || bad.error.message;
      }

      stage = "cleaning expired tokens";
      const dead = [];
      res.responses.forEach((r, idx) => {
        const code = r.error && r.error.code;
        if (code === "messaging/registration-token-not-registered" || code === "messaging/invalid-registration-token") {
          dead.push(chunk[idx]);
        }
      });
      if (dead.length) await PushSubscriber.deleteMany({ token: { $in: dead } });
    }
    return { total: tokens.length, sent, failed, firstError };
  } catch (e) {
    console.error(`Push failed while ${stage}:`, e.stack || e);
    e.message = `[${stage}] ${e.message}`;
    throw e;
  }
}

// Sends one notification to a single device. Used for the "alerts are on" confirmation.
async function notifyToken(token, { title, body, url }) {
  try {
    if (!initFirebase()) return { ok: false, error: "FIREBASE_SERVICE_ACCOUNT is missing on the server" };
    await getMessaging().send({ token, ...buildMessage({ title, body, url }) });
    return { ok: true };
  } catch (e) {
    console.error("notifyToken failed:", e.code || e.message);
    return { ok: false, error: e.code || e.message };
  }
}

module.exports = { notifyAll, notifyToken };
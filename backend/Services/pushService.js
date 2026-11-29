const admin = require("firebase-admin");
const PushSubscriber = require("../Models/PushSubscriber");

const SITE_LINK = "https://syntaxerrorr.com/openings";

function initFirebase() {
  if (admin.apps.length) return true;
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT; // the full service-account JSON (on a single line)
  if (!raw) {
    console.warn("FIREBASE_SERVICE_ACCOUNT missing, skipping push notifications");
    return false;
  }
  const cred = JSON.parse(raw);
  cred.private_key = cred.private_key.replace(/\\n/g, "\n");
  admin.initializeApp({ credential: admin.credential.cert(cred) });
  return true;
}

// Sends a push to every subscriber and removes expired tokens from the DB.
async function notifyAll({ title, body }) {
  if (!initFirebase()) return;
  const subs = await PushSubscriber.find().select("token").lean();
  const tokens = subs.map((s) => s.token);

  for (let i = 0; i < tokens.length; i += 500) {
    const chunk = tokens.slice(i, i + 500);
    const res = await admin.messaging().sendEachForMulticast({
      tokens: chunk,
      notification: { title, body },
      webpush: { fcmOptions: { link: SITE_LINK } },
    });
    const dead = [];
    res.responses.forEach((r, idx) => {
      const code = r.error && r.error.code;
      if (code === "messaging/registration-token-not-registered" || code === "messaging/invalid-registration-token") {
        dead.push(chunk[idx]);
      }
    });
    if (dead.length) await PushSubscriber.deleteMany({ token: { $in: dead } });
  }
}

module.exports = { notifyAll };
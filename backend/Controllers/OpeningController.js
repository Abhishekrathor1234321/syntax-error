const Opening = require("../Models/Opening");
const PushSubscriber = require("../Models/PushSubscriber");
const { notifyAll, notifyToken } = require("../Services/pushService");

const clean = (b = {}) => ({
  type: b.type === "Internship" ? "Internship" : "Job",
  company: String(b.company || "").trim(),
  title: String(b.title || "").trim(),
  message: String(b.message || "").trim(),
  applyLink: String(b.applyLink || "").trim(),
});
// Builds the notification text from the post message: first line = headline, the rest = details.
// "*" bold markers and WhatsApp-style "> " quote marks are removed.
const clip = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);
const notificationText = (d) => {
  const lines = d.message
    .replace(/\*+/g, "")
    .replace(/^\s*>\s?/gm, "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  const headline = lines[0] || d.title;
  const details = lines.slice(1).join("\n");
  return {
    title: clip(headline, 120),
    body: clip(details || `${d.title}${d.company ? " at " + d.company : ""}`, 600),
  };
};
const isValid = (d) => d.title && d.message && /^https?:\/\//i.test(d.applyLink);

// PUBLIC: all openings, newest first
exports.list = async (req, res) => {
  try {
    const openings = await Opening.find().sort({ createdAt: -1 }).limit(200).lean();
    res.json({ success: true, openings });
  } catch (e) {
    res.status(500).json({ success: false, message: "Could not load openings" });
  }
};

// ADMIN: create a post
exports.create = async (req, res) => {
  try {
    const data = clean(req.body);
    if (!isValid(data)) return res.status(400).json({ success: false, message: "Title, message and a valid apply link are required" });
    const notify = req.body.notify === true;
    const opening = await Opening.create({ ...data, notify });

    let push = null;
    if (notify) {
      try {
        const text = notificationText(data);
        push = await notifyAll({
          title: text.title,
          body: text.body,
          url: `https://syntaxerrorr.com/openings#${opening._id}`, // opens this exact post
        });
      } catch (e) { console.error("Push failed:", e.message); push = { error: e.message }; } // the post stays saved even if the push fails
    }
    res.json({ success: true, opening, push });
  } catch (e) {
    res.status(500).json({ success: false, message: "Could not create opening" });
  }
};

// ADMIN: edit (createdAt and likes stay the same, no notification is sent again)
exports.update = async (req, res) => {
  try {
    const data = clean(req.body);
    if (!isValid(data)) return res.status(400).json({ success: false, message: "Title, message and a valid apply link are required" });
    const opening = await Opening.findByIdAndUpdate(req.params.id, data, { new: true });
    if (!opening) return res.status(404).json({ success: false, message: "Opening not found" });
    res.json({ success: true, opening });
  } catch (e) {
    res.status(500).json({ success: false, message: "Could not update opening" });
  }
};

// ADMIN: delete a post
exports.remove = async (req, res) => {
  try {
    await Opening.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ success: false, message: "Could not delete opening" });
  }
};

// PUBLIC: like / unlike
exports.like = async (req, res) => {
  try {
    const liked = req.body.liked === true;
    const filter = liked ? { _id: req.params.id } : { _id: req.params.id, likes: { $gt: 0 } };
    const opening = await Opening.findOneAndUpdate(filter, { $inc: { likes: liked ? 1 : -1 } }, { new: true });
    res.json({ success: true, likes: opening ? opening.likes : 0 });
  } catch (e) {
    res.status(500).json({ success: false });
  }
};

// PUBLIC: save / remove a push token
exports.subscribe = async (req, res) => {
  const token = String(req.body.token || "");
  if (!token) return res.status(400).json({ success: false });
  const r = await PushSubscriber.updateOne({ token }, { token }, { upsert: true });
  // New subscriber: send a confirmation notification right away, so they can see that alerts work
  let welcome = null;
  if (r.upsertedCount > 0) {
    welcome = await notifyToken(token, {
      title: "You're all set! 🔔",
      body: "You will get an alert here whenever Syntax Error posts a new job or internship.",
    });
  }
  res.json({ success: true, welcome });
};

exports.unsubscribe = async (req, res) => {
  const token = String(req.body.token || "");
  if (token) await PushSubscriber.deleteOne({ token });
  res.json({ success: true });
};

// PUBLIC: how many people have alerts turned on
exports.subscriberCount = async (req, res) => {
  try {
    const count = await PushSubscriber.countDocuments();
    res.json({ success: true, count });
  } catch (e) {
    res.status(500).json({ success: false });
  }
};
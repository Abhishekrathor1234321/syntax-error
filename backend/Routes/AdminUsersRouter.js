const router = require("express").Router();
const mongoose = require("mongoose");
const auth = require("../Middlewares/Auth");
const admin = require("../Middlewares/Admin");
const User = require("../Models/User");
const { Commission } = require("../Models/Referral");

const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "users" },
  month: String,
  tcs: { type: Number, default: 0 },
  practice: { type: Number, default: 0 },
  jobs: { type: Number, default: 0 },
  lastPing: Date
});
schema.index({ user: 1, month: 1 }, { unique: true });
const Activity = mongoose.model("activities", schema);

// Months in Indian time. 0 = this month, 1 = last month
const monthKey = (back) => {
  const d = new Date(Date.now() + 19800000);
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() - back);
  return d.toISOString().slice(0, 7);
};
const monthStart = (back) => new Date(`${monthKey(back)}-01T00:00:00+05:30`);
const period = (q) => {
  const back = q === "last" ? 1 : 0;
  return { month: monthKey(back), createdAt: { $gte: monthStart(back), $lt: monthStart(back - 1) } };
};

const safe = fn => (req, res) => fn(req, res).catch(err => {
  console.error("members error:", err);
  res.status(500).json({ success: false, message: "Server error" });
});

// Called once a minute by the website
router.post("/ping", auth, safe(async (req, res) => {
  const { page } = req.body;
  if (["tcs", "practice", "jobs"].includes(page)) {
    try {
      await Activity.updateOne(
        { user: req.user._id, month: monthKey(0), lastPing: { $not: { $gt: new Date(Date.now() - 50000) } } },
        { $inc: { [page]: 1 }, $set: { lastPing: new Date() } },
        { upsert: true }
      );
    } catch (e) {
      if (e.code !== 11000) throw e; // already counted this minute
    }
  }
  res.json({ success: true });
}));

router.get("/", auth, admin, safe(async (req, res) => {
  const { search = "", sort = "time", page = 1 } = req.query;
  const { month, createdAt } = period(req.query.period);
  const [users, earned, acts] = await Promise.all([
    User.aggregate([{ $project: { name: 1, email: 1, courses: { $size: { $ifNull: ["$purchasedCourses", []] } } } }]),
    Commission.aggregate([
      { $match: { status: { $ne: "rejected" }, createdAt } },
      { $group: { _id: "$referrer", referrals: { $sum: 1 }, earnings: { $sum: "$commission" } } }
    ]),
    Activity.find({ month }).lean()
  ]);

  const e = new Map(earned.map(x => [String(x._id), x]));
  const a = new Map(acts.map(x => [String(x.user), x]));
  const q = String(search).toLowerCase();

  const list = users
    .filter(u => `${u.name} ${u.email}`.toLowerCase().includes(q))
    .map(u => {
      const { tcs = 0, practice = 0, jobs = 0 } = a.get(String(u._id)) || {};
      const { referrals = 0, earnings = 0 } = e.get(String(u._id)) || {};
      return { ...u, tcs, practice, jobs, time: tcs + practice + jobs, referrals, earnings };
    })
    .sort((x, y) => (y[sort] || 0) - (x[sort] || 0));

  res.json({ success: true, total: list.length, users: list.slice((page - 1) * 50, page * 50) });
}));

router.get("/:id", auth, admin, safe(async (req, res) => {
  const { createdAt } = period(req.query.period);
  const user = await User.findById(req.params.id).select("-password").lean();
  const commissions = await Commission.find({ referrer: req.params.id, createdAt }).lean();
  res.json({ success: true, user, commissions });
}));

module.exports = router;
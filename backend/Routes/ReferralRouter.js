const router = require("express").Router();
const crypto = require("crypto");
const auth = require("../Middlewares/Auth");
const admin = require("../Middlewares/Admin");
const User = require("../Models/User");
const { Commission, getSettings } = require("../Models/Referral");

const safe = fn => (req, res) => fn(req, res).catch(err => {
  console.error("referral error:", err);
  res.status(500).json({ success: false, message: "Server error" });
});
const fail = (res, message) => res.status(400).json({ success: false, message });

router.get("/public", safe(async (req, res) => {
  const { enabled, percent, disabledCourses } = await getSettings();
  res.json({ success: true, settings: { enabled, percent, disabledCourses } });
}));

router.get("/me", auth, safe(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user.affCode) {
    user.affCode = crypto.randomBytes(4).toString("hex");
    await user.save();
  }
  const history = await Commission.find({ referrer: user._id }).select("-buyerEmail").sort("-createdAt");
  res.json({ success: true, affCode: user.affCode, upiId: user.upiId || "", history, settings: await getSettings() });
}));

router.put("/upi", auth, safe(async (req, res) => {
  const upiId = String(req.body.upiId || "").trim();
  if (!/^[\w.\-]{2,}@[a-zA-Z]{2,}$/.test(upiId)) return fail(res, "Enter a valid UPI ID");
  await User.updateOne({ _id: req.user._id }, { upiId });
  res.json({ success: true });
}));

router.get("/admin/list", auth, admin, safe(async (req, res) => {
  const list = await Commission.find().populate("referrer", "name email upiId").sort("-createdAt");
  res.json({ success: true, list, settings: await getSettings() });
}));

router.put("/admin/settings", auth, admin, safe(async (req, res) => {
  const s = await getSettings();
  const { enabled, percent, disabledCourses } = req.body;
  s.set({ enabled, percent, disabledCourses });
  await s.save();
  res.json({ success: true, settings: s });
}));

router.patch("/admin/status/:id", auth, admin, safe(async (req, res) => {
  const { status } = req.body;
  if (!["approved", "on_hold", "rejected"].includes(status)) return fail(res, "Invalid status");
  const c = await Commission.findById(req.params.id);
  if (!c || c.status === "paid") return fail(res, "This cannot be changed");
  if (status === "approved" && Date.now() - c.createdAt < 1 * 86400000) return fail(res, "1 day has not passed yet");
  c.status = status;
  await c.save();
  res.json({ success: true });
}));

// First send the money by UPI, then call this to mark it as paid
router.post("/admin/pay/:userId", auth, admin, safe(async (req, res) => {
  const user = await User.findById(req.params.userId);
  const due = await Commission.find({ referrer: req.params.userId, status: "approved" });
  const total = due.reduce((sum, c) => sum + c.commission, 0);
  if (!user?.upiId || total <= 0) return fail(res, "UPI ID is missing or there is nothing to pay");
  await Commission.updateMany({ _id: { $in: due.map(c => c._id) } }, { status: "paid", paidAt: new Date(), paidUpi: user.upiId });
  res.json({ success: true, total });
}));

module.exports = router;
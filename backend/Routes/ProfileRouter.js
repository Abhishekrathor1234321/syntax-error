const router = require("express").Router();
const auth = require("../Middlewares/Auth");
const User = require("../Models/User");

const FIELDS = ["year", "batch", "branch", "college", "phone", "city", "interests"];

router.get("/", auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select("name profile").lean();
    res.json({ success: true, details: { ...user.profile, name: user.name } });
  } catch (e) {
    res.status(500).json({ success: false, message: "Server error" });
  }
});

router.put("/", auth, async (req, res) => {
  try {
    const clean = (v) => String(v || "").trim().slice(0, 200);
    const name = clean(req.body.name);
    const profile = Object.fromEntries(FIELDS.map((f) => [f, clean(req.body[f])]));
    if (!name) return res.status(400).json({ success: false, message: "Name is required" });
    if (profile.phone && !/^[6-9]\d{9}$/.test(profile.phone)) {
      return res.status(400).json({ success: false, message: "Enter a valid 10-digit mobile number" });
    }
    await User.updateOne({ _id: req.user._id }, { $set: { name, profile } });
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ success: false, message: "Server error" });
  }
});

module.exports = router;
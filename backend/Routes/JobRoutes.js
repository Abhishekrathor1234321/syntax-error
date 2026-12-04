const express = require("express");
const router = express.Router();
const c = require("../Controllers/JobController");

const ensureAuth = require("../Middlewares/Auth");
const adminOnly = require("../Middlewares/Admin");
const User = require("../Models/User");

// ensureAuth puts the decoded JWT in req.user. Use its id if present, otherwise find the user by email.
const withUserId = async (req, res, next) => {
  try {
    const t = req.user || {};
    let id = t._id || t.id || t.userId;
    if (!id && t.email) {
      const u = await User.findOne({ email: t.email }).select("_id").lean();
      id = u && u._id;
    }
    if (!id) return res.status(401).json({ success: false, message: "User not found" });
    req.userId = id;
    next();
  } catch (e) {
    res.status(500).json({ success: false });
  }
};
const student = [ensureAuth, withUserId];

// ----- Public (students can browse without logging in) -----
router.get("/", c.list);
router.get("/facets", c.facets);
router.get("/closing-soon", c.closingSoon);
router.get("/trending", c.trending);
router.get("/remote", c.remote);
router.get("/referrals", c.referrals);
router.get("/calendar", c.calendar);
router.get("/compare", c.compare);
router.get("/company/:slug", c.byCompany);

// ----- Logged-in students (these MUST stay above "/:id") -----
router.get("/profile", ...student, c.getProfile);
router.put("/profile", ...student, c.saveProfile);
router.get("/for-me", ...student, c.forMe);
router.get("/me/tracker", ...student, c.myTracker);

// ----- Admin (these MUST stay above "/:id") -----
router.get("/admin/list", ensureAuth, adminOnly, c.adminList);
router.get("/admin/counts", ensureAuth, adminOnly, c.adminCounts);
router.get("/admin/duplicates", ensureAuth, adminOnly, c.duplicates);
router.post("/", ensureAuth, adminOnly, c.create);

// ----- Single job -----
router.get("/:id", c.getOne);
router.get("/:id/similar", c.similar);
router.put("/:id/track", ...student, c.track);
router.post("/:id/viewed", ...student, c.markViewed);
router.post("/:id/report", ...student, c.report);
router.put("/:id/status", ensureAuth, adminOnly, c.setStatus);
router.put("/:id", ensureAuth, adminOnly, c.update);
router.delete("/:id", ensureAuth, adminOnly, c.remove);

module.exports = router;
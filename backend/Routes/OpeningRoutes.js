const express = require("express");
const router = express.Router();
const c = require("../Controllers/OpeningController");

const ensureAuth = require("../Middlewares/Auth");
const adminOnly = require("../Middlewares/Admin");

// Public
router.get("/", c.list);
router.get("/subscribers/count", c.subscriberCount);
router.post("/subscribe", c.subscribe);
router.delete("/subscribe", c.unsubscribe);
router.post("/:id/like", c.like);

// Admin only (Auth verifies the token first, then Admin checks the email)
router.post("/", ensureAuth, adminOnly, c.create);
router.put("/:id", ensureAuth, adminOnly, c.update);
router.delete("/:id", ensureAuth, adminOnly, c.remove);

module.exports = router;
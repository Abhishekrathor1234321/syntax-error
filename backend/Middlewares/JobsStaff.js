const JobManager = require("../Models/JobManager");

// Same owner email as Middlewares/Admin.js. You can also set ADMIN_EMAIL in .env.
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || "abhishekrathor7447@gmail.com").toLowerCase();

// "admin" = the owner, "manager" = an email the owner added in the Jobs dashboard, null = nobody special
const roleOf = async (req) => {
  const email = String((req.user && req.user.email) || "").toLowerCase();
  if (!email) return null;
  if (email === ADMIN_EMAIL) return "admin";
  return (await JobManager.exists({ email })) ? "manager" : null;
};

// Use AFTER ensureAuth. Lets the owner and added managers through, blocks everyone else.
const jobsStaff = async (req, res, next) => {
  try {
    const role = await roleOf(req);
    if (!role) return res.status(403).json({ success: false, message: "Jobs access required" });
    req.jobsRole = role;
    next();
  } catch (e) {
    res.status(500).json({ success: false });
  }
};

module.exports = jobsStaff;
module.exports.roleOf = roleOf;
const mongoose = require("mongoose");
const Job = require("../Models/Job");
const StudentProfile = require("../Models/StudentProfile");
const JobTracker = require("../Models/JobTracker");
const JobReport = require("../Models/JobReport");
const Visitor = require("../Models/Visitor");
const JobManager = require("../Models/JobManager");
const { roleOf } = require("../Middlewares/JobsStaff");
const { parseJobs } = require("../Services/jobParser");

// ---------- helpers ----------
// req.userId is set by the withUserId middleware in JobRoutes.js (JWT id, or looked up by email)
const uid = (req) => req.userId || req.user?._id || req.user?.id;

const isId = (v) => mongoose.isValidObjectId(v);
const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const list = (v) => (Array.isArray(v) ? v : typeof v === "string" ? v.split(",") : []).map((s) => String(s).trim()).filter(Boolean);
const nums = (v) => list(v).map(Number).filter((n) => Number.isFinite(n));
const rx = (s) => new RegExp(esc(s), "i");
const anyCase = (arr) => arr.map((s) => new RegExp(`^${esc(s)}$`, "i"));
const httpUrl = (u) => /^https?:\/\//i.test(u || "");

// Dates are handled in IST because the audience is in India
const IST = 5.5 * 3600 * 1000;
const DAY = 86400000;
const startOfDayIST = (d) => {
  const t = new Date(d.getTime() + IST);
  t.setUTCHours(0, 0, 0, 0);
  return new Date(t.getTime() - IST);
};
const parseDay = (s) => {
  const d = new Date(`${s}T00:00:00+05:30`);
  return isNaN(d) ? null : d;
};

function dateRange(q, now) {
  const today = startOfDayIST(now);
  switch (q.date) {
    case "today": return { $gte: today };
    case "yesterday": return { $gte: new Date(today - DAY), $lt: today };
    case "7d": return { $gte: new Date(now - 7 * DAY) };
    case "30d": return { $gte: new Date(now - 30 * DAY) };
    case "custom": {
      const from = q.from && parseDay(q.from);
      const to = q.to && parseDay(q.to);
      const r = {};
      if (from) r.$gte = from;
      if (to) r.$lt = new Date(to.getTime() + DAY); // include the whole "to" day
      return Object.keys(r).length ? r : null;
    }
    default: return null;
  }
}

// Status filter. "live" (default for students) = Active + Verification Needed, already open, not past expiry.
function statusClause(status, now) {
  const notExpired = { $or: [{ expiryDate: null }, { expiryDate: { $gt: now } }] };
  switch (status) {
    case "all": return null;
    case "Upcoming": return { openingDate: { $gt: now } };
    case "Expired": return { $or: [{ status: "Expired" }, { expiryDate: { $lte: now } }] };
    case "Active": return { status: "Active", openingDate: { $lte: now }, ...notExpired };
    case "Verification Needed": return { status: "Verification Needed", openingDate: { $lte: now }, ...notExpired };
    default: return { status: { $in: ["Active", "Verification Needed"] }, openingDate: { $lte: now }, ...notExpired };
  }
}

function effectiveStatus(j, now = new Date()) {
  if (j.status === "Expired" || (j.expiryDate && new Date(j.expiryDate) <= now)) return "Expired";
  if (new Date(j.openingDate) > now) return "Upcoming";
  return j.status;
}

function buildFilter(q, { admin = false } = {}) {
  const now = new Date();
  const and = [];
  if (!admin) and.push({ isPublished: true });
  const sc = statusClause(q.status || (admin ? "all" : "live"), now);
  if (sc) and.push(sc);

  // empty array in DB = open to everyone, so it matches any selected batch/degree/branch
  const openOr = (field, values) => and.push({ $or: [{ [field]: { $size: 0 } }, { [field]: { $in: values } }] });
  if (nums(q.batch).length) openOr("eligibility.batches", nums(q.batch));
  if (list(q.degree).length) openOr("eligibility.degrees", anyCase(list(q.degree)));
  if (list(q.branch).length) openOr("eligibility.branches", anyCase(list(q.branch)));

  if (list(q.type).length) and.push({ type: { $in: list(q.type) } });
  if (list(q.workMode).length) and.push({ workMode: { $in: list(q.workMode) } });
  if (list(q.location).length) and.push({ locations: { $in: list(q.location).map(rx) } });
  if (q.company) and.push({ company: rx(q.company) });
  if (q.role) and.push({ title: rx(q.role) });
  if (q.q) and.push({ $or: [{ title: rx(q.q) }, { company: rx(q.q) }, { skills: rx(q.q) }] });
  if (q.referral === "true") and.push({ isReferral: true });
  if (q.minSalary && Number(q.minSalary) > 0) and.push({ "salary.monthlyMax": { $gte: Number(q.minSalary) } }); // INR per month

  const dr = dateRange(q, now);
  if (dr) and.push({ openingDate: dr });
  return and.length ? { $and: and } : {};
}

const SORTS = {
  newest: { openingDate: -1 },
  deadline: { expiryDate: 1, openingDate: -1 },
  salary: { "salary.monthlyMax": -1, openingDate: -1 },
  popular: { saves: -1, views: -1, openingDate: -1 },
};

// Eligibility match against a profile (profile comes from query params for guests, or from the DB for logged-in students)
function matchJob(job, p) {
  if (!p || (!p.batch && !p.degree && !p.branch)) return null;
  const e = job.eligibility || {};
  const checks = [];
  const add = (field, allowed, value, label) => {
    if (!value) return;
    if (!allowed || !allowed.length) return checks.push({ field, ok: true, text: `${field}: open to all` });
    const ok = allowed.map((a) => String(a).toLowerCase()).includes(String(value).toLowerCase());
    checks.push({ field, ok, text: ok ? `${field}: ${label} is eligible` : `${field}: only for ${allowed.join(", ")}` });
  };
  add("Batch", e.batches, p.batch, p.batch);
  add("Degree", e.degrees, p.degree, p.degree);
  add("Branch", e.branches, p.branch, p.branch);
  const matchedSkills = (job.skills || []).filter((s) => (p.skills || []).some((x) => x.toLowerCase() === s.toLowerCase()));
  const passed = checks.filter((c) => c.ok).length;
  return {
    eligible: checks.length > 0 && passed === checks.length,
    score: checks.length ? Math.round((passed / checks.length) * 100) : 0,
    reasons: checks,
    matchedSkills,
    minCgpa: e.minCgpa || null,
  };
}

const decorate = (j, profile) => ({ ...j, effectiveStatus: effectiveStatus(j), match: matchJob(j, profile) });

const profileFromQuery = (q) =>
  q.pBatch || q.pDegree || q.pBranch
    ? { batch: q.pBatch, degree: q.pDegree, branch: q.pBranch, skills: list(q.pSkills) }
    : null;

// ---------- body cleaning ----------
function cleanJob(b = {}) {
  const o = {};
  ["title", "company", "companyLogo", "description", "applyLink", "referralInfo"].forEach((k) => {
    if (b[k] !== undefined) o[k] = String(b[k]).trim().slice(0, 10000);
  });
  if (b.type !== undefined && Job.TYPES.includes(b.type)) o.type = b.type;
  if (b.workMode !== undefined && Job.MODES.includes(b.workMode)) o.workMode = b.workMode;
  if (b.locations !== undefined) o.locations = list(b.locations);
  if (b.skills !== undefined) o.skills = list(b.skills);
  if (b.isReferral !== undefined) o.isReferral = !!b.isReferral;
  if (b.isPublished !== undefined) o.isPublished = !!b.isPublished;
  if (b.openingDate) { const d = new Date(b.openingDate); if (!isNaN(d)) o.openingDate = d; }
  if (b.expiryDate !== undefined) {
    const d = b.expiryDate ? new Date(b.expiryDate) : null; // "" / null = no expiry date
    o.expiryDate = d && !isNaN(d) ? d : null;
  }
  if (b.salary) {
    const n = (v) => (v === "" || v == null || isNaN(Number(v)) ? undefined : Number(v));
    o.salary = {
      min: n(b.salary.min), max: n(b.salary.max),
      period: b.salary.period === "year" ? "year" : "month",
      currency: b.salary.currency || "INR",
      text: String(b.salary.text || "").trim(),
    };
  }
  if (b.eligibility) {
    o.eligibility = {
      batches: nums(b.eligibility.batches),
      degrees: list(b.eligibility.degrees),
      branches: list(b.eligibility.branches),
      minCgpa: Number(b.eligibility.minCgpa) || undefined,
      notes: String(b.eligibility.notes || "").trim(),
    };
  }
  return o;
}

// ---------- PUBLIC ----------
exports.list = async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit) || 12, 50);
    const sort = SORTS[req.query.sort] || SORTS.newest;
    const filter = buildFilter(req.query);
    const [jobs, total] = await Promise.all([
      Job.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).select("-description").lean(),
      Job.countDocuments(filter),
    ]);
    const profile = profileFromQuery(req.query);
    res.json({ success: true, jobs: jobs.map((j) => decorate(j, profile)), total, page, pages: Math.ceil(total / limit) });
  } catch (e) {
    console.error(e);
    res.status(500).json({ success: false, message: "Could not load jobs" });
  }
};

// Dropdown values for the filter UI (only from live jobs)
exports.facets = async (req, res) => {
  try {
    const f = buildFilter({});
    const [companies, locations, batches, degrees, branches] = await Promise.all([
      Job.distinct("company", f), Job.distinct("locations", f), Job.distinct("eligibility.batches", f),
      Job.distinct("eligibility.degrees", f), Job.distinct("eligibility.branches", f),
    ]);
    const s = (a) => a.filter(Boolean).sort();
    res.json({ success: true, companies: s(companies), locations: s(locations), batches: batches.sort(), degrees: s(degrees), branches: s(branches) });
  } catch (e) {
    res.status(500).json({ success: false });
  }
};

const sectionList = (extra, sort, limit = 10) => async (req, res) => {
  try {
    const filter = { $and: [buildFilter({}), ...(typeof extra === "function" ? [extra()] : [extra])] };
    const jobs = await Job.find(filter).sort(sort).limit(limit).select("-description").lean();
    res.json({ success: true, jobs: jobs.map((j) => decorate(j, profileFromQuery(req.query))) });
  } catch (e) {
    res.status(500).json({ success: false });
  }
};
exports.closingSoon = sectionList(() => ({ expiryDate: { $gt: new Date(), $lte: new Date(Date.now() + 7 * DAY) } }), { expiryDate: 1 });
exports.trending = sectionList({}, SORTS.popular);
exports.remote = sectionList({ workMode: "Remote" }, SORTS.newest, 20);
exports.referrals = sectionList({ isReferral: true }, SORTS.newest, 20);

// Deadline calendar: jobs that have an expiryDate inside ?month=YYYY-MM
exports.calendar = async (req, res) => {
  try {
    const m = /^\d{4}-\d{2}$/.test(req.query.month || "") ? req.query.month : new Date().toISOString().slice(0, 7);
    const start = parseDay(`${m}-01`);
    const next = new Date(start); next.setUTCMonth(next.getUTCMonth() + 1);
    const jobs = await Job.find({ $and: [buildFilter({}), { expiryDate: { $gte: start, $lt: next } }] })
      .sort({ expiryDate: 1 }).select("title company companyLogo expiryDate applyLink type").lean();
    res.json({ success: true, month: m, jobs });
  } catch (e) {
    res.status(500).json({ success: false });
  }
};

exports.byCompany = async (req, res) => {
  try {
    const filter = { $and: [buildFilter(req.query), { companySlug: req.params.slug }] };
    const jobs = await Job.find(filter).sort(SORTS.newest).select("-description").lean();
    const any = jobs[0] || (await Job.findOne({ companySlug: req.params.slug }).lean());
    if (!any) return res.status(404).json({ success: false, message: "Company not found" });
    res.json({
      success: true,
      company: { name: any.company, slug: any.companySlug, logo: any.companyLogo },
      jobs: jobs.map((j) => decorate(j, profileFromQuery(req.query))),
    });
  } catch (e) {
    res.status(500).json({ success: false });
  }
};

// Job comparison: /jobs/compare?ids=a,b,c (max 4)
exports.compare = async (req, res) => {
  try {
    const ids = list(req.query.ids).filter(isId).slice(0, 4);
    const jobs = await Job.find({ _id: { $in: ids }, isPublished: true }).lean();
    res.json({ success: true, jobs: jobs.map((j) => decorate(j, profileFromQuery(req.query))) });
  } catch (e) {
    res.status(500).json({ success: false });
  }
};

exports.getOne = async (req, res) => {
  try {
    if (!isId(req.params.id)) return res.status(404).json({ success: false, message: "Job not found" });
    const job = await Job.findOneAndUpdate({ _id: req.params.id, isPublished: true }, { $inc: { views: 1 } }, { new: true }).lean();
    if (!job) return res.status(404).json({ success: false, message: "Job not found" });
    res.json({ success: true, job: decorate(job, profileFromQuery(req.query)) });
  } catch (e) {
    res.status(500).json({ success: false });
  }
};

exports.similar = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id).lean();
    if (!job) return res.status(404).json({ success: false });
    const or = [{ company: job.company }, { type: job.type }];
    if (job.skills?.length) or.push({ skills: { $in: job.skills } });
    if (job.locations?.length) or.push({ locations: { $in: job.locations } });
    const jobs = await Job.find({ $and: [buildFilter({}), { _id: { $ne: job._id } }, { $or: or }] })
      .sort(SORTS.newest).limit(6).select("-description").lean();
    res.json({ success: true, jobs: jobs.map((j) => decorate(j)) });
  } catch (e) {
    res.status(500).json({ success: false });
  }
};

// ---------- STUDENT (needs ensureAuth) ----------
exports.getProfile = async (req, res) => {
  const profile = await StudentProfile.findOne({ user: uid(req) }).lean();
  res.json({ success: true, profile });
};

exports.saveProfile = async (req, res) => {
  try {
    const b = req.body || {};
    const data = {
      name: String(b.name || "").trim(),
      passingYear: Number(b.passingYear) || undefined,
      degree: String(b.degree || "").trim(),
      branch: String(b.branch || "").trim(),
      semester: Number(b.semester) || undefined,
      skills: list(b.skills),
      preferredLocations: list(b.preferredLocations),
    };
    const profile = await StudentProfile.findOneAndUpdate({ user: uid(req) }, data, { new: true, upsert: true, setDefaultsOnInsert: true });
    res.json({ success: true, profile });
  } catch (e) {
    res.status(500).json({ success: false, message: "Could not save profile" });
  }
};

// Jobs matching the saved profile (batch/degree/branch + preferred locations if any)
exports.forMe = async (req, res) => {
  try {
    const p = await StudentProfile.findOne({ user: uid(req) }).lean();
    if (!p) return res.json({ success: true, needsProfile: true, jobs: [] });
    const q = { batch: p.passingYear, degree: p.degree, branch: p.branch, ...req.query };
    const filter = buildFilter(q);
    const jobs = await Job.find(filter).sort(SORTS.newest).limit(30).select("-description").lean();
    const profile = { batch: p.passingYear, degree: p.degree, branch: p.branch, skills: p.skills };
    const out = jobs.map((j) => decorate(j, profile)).sort((a, b) => (b.match?.matchedSkills.length || 0) - (a.match?.matchedSkills.length || 0));
    res.json({ success: true, jobs: out });
  } catch (e) {
    res.status(500).json({ success: false });
  }
};

// Save / unsave and application stage in one endpoint: PUT /jobs/:id/track { saved?, status?, notes? }
exports.track = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isId(id)) return res.status(404).json({ success: false });
    const { saved, status, notes } = req.body || {};
    if (status && !JobTracker.STAGES.includes(status)) return res.status(400).json({ success: false, message: "Invalid status" });

    const prev = await JobTracker.findOne({ user: uid(req), job: id });
    const set = {};
    if (typeof saved === "boolean") set.saved = saved;
    if (status) {
      set.status = status;
      if (status === "Saved") set.saved = true;
      if (status === "Applied" && !prev?.appliedAt) set.appliedAt = new Date();
    }
    if (notes !== undefined) set.notes = String(notes).slice(0, 1000);

    const tracker = await JobTracker.findOneAndUpdate({ user: uid(req), job: id }, { $set: set }, { new: true, upsert: true, setDefaultsOnInsert: true });
    const wasSaved = !!prev?.saved;
    if (tracker.saved !== wasSaved) await Job.updateOne({ _id: id }, { $inc: { saves: tracker.saved ? 1 : -1 } });
    res.json({ success: true, tracker });
  } catch (e) {
    res.status(500).json({ success: false, message: "Could not update" });
  }
};

exports.markViewed = async (req, res) => {
  try {
    if (!isId(req.params.id)) return res.status(404).json({ success: false });
    await JobTracker.updateOne({ user: uid(req), job: req.params.id }, { $set: { lastViewedAt: new Date() } }, { upsert: true });
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ success: false });
  }
};

// GET /jobs/me/tracker?view=saved|applied|recent  (omit view = everything tracked)
exports.myTracker = async (req, res) => {
  try {
    const f = { user: uid(req) };
    let sort = { updatedAt: -1 };
    if (req.query.view === "saved") f.saved = true;
    else if (req.query.view === "applied") f.status = { $in: ["Applied", "Assessment", "Interview", "Selected", "Rejected"] };
    else if (req.query.view === "recent") { f.lastViewedAt = { $ne: null }; sort = { lastViewedAt: -1 }; }
    const rows = await JobTracker.find(f).sort(sort).limit(100).populate("job", "-description").lean();
    const items = rows.filter((r) => r.job).map((r) => ({ ...r, job: { ...r.job, effectiveStatus: effectiveStatus(r.job) } }));
    res.json({ success: true, items });
  } catch (e) {
    res.status(500).json({ success: false });
  }
};

// Reports never mark a job Expired by themselves: enough "Expired" reports only send it to re-verification.
exports.report = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason, note } = req.body || {};
    if (!isId(id) || !["Expired", "Fake", "Wrong details", "Other"].includes(reason)) return res.status(400).json({ success: false, message: "Invalid report" });
    try {
      await JobReport.create({ job: id, user: uid(req), reason, note: String(note || "").slice(0, 500) });
    } catch (e) {
      if (e.code === 11000) return res.json({ success: true, message: "You already reported this" });
      throw e;
    }
    await Job.updateOne({ _id: id }, { $inc: { reportCount: 1 } });
    const distinct = (await JobReport.distinct("user", { job: id, resolved: false, reason: { $in: ["Expired", "Fake"] } })).length;
    if (distinct >= 3) await Job.updateOne({ _id: id, status: "Active" }, { $set: { status: "Verification Needed", "verification.lastReason": "Multiple student reports" } });
    res.json({ success: true, message: "Thanks, we will check this job" });
  } catch (e) {
    res.status(500).json({ success: false });
  }
};

// ---------- ADMIN (ensureAuth + adminOnly) ----------
exports.adminList = async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit) || 20, 100);
    const filter = buildFilter(req.query, { admin: true });
    const [jobs, total] = await Promise.all([
      Job.find(filter).sort(SORTS[req.query.sort] || SORTS.newest).skip((page - 1) * limit).limit(limit).lean(),
      Job.countDocuments(filter),
    ]);
    res.json({ success: true, jobs: jobs.map((j) => ({ ...j, effectiveStatus: effectiveStatus(j) })), total, page, pages: Math.ceil(total / limit) });
  } catch (e) {
    res.status(500).json({ success: false });
  }
};

exports.adminCounts = async (req, res) => {
  const now = new Date();
  const c = (s) => Job.countDocuments(statusClause(s, now) || {});
  const [active, upcoming, expired, verification, reports] = await Promise.all([
    c("Active"), c("Upcoming"), c("Expired"), c("Verification Needed"), JobReport.countDocuments({ resolved: false }),
  ]);
  res.json({ success: true, active, upcoming, expired, verification, openReports: reports });
};

exports.create = async (req, res) => {
  try {
    const data = cleanJob(req.body);
    if (!data.title || !data.company || !httpUrl(data.applyLink)) return res.status(400).json({ success: false, message: "Title, company and a valid apply link are required" });
    const job = new Job({ ...data, createdBy: uid(req) });
    await job.validate();
    const dup = await Job.findOne({ linkKey: require("crypto").createHash("md5").update(Job.normalizeLink(data.applyLink)).digest("hex") }).select("title company").lean();
    if (dup && req.body.force !== true) return res.status(409).json({ success: false, duplicate: dup, message: "A job with this apply link already exists" });
    await job.save();
    res.json({ success: true, job });
  } catch (e) {
    if (e.name === "ValidationError") return res.status(400).json({ success: false, message: e.message });
    console.error(e);
    res.status(500).json({ success: false, message: "Could not create job" });
  }
};

exports.update = async (req, res) => {
  try {
    if (!isId(req.params.id)) return res.status(404).json({ success: false });
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ success: false, message: "Job not found" });
    const data = cleanJob(req.body);
    if (data.applyLink !== undefined && !httpUrl(data.applyLink)) return res.status(400).json({ success: false, message: "Valid apply link required" });
    job.set(data); // .save() (not findByIdAndUpdate) so slug / linkKey / monthlyMax hooks run
    await job.save();
    res.json({ success: true, job });
  } catch (e) {
    res.status(500).json({ success: false, message: "Could not update job" });
  }
};

exports.remove = async (req, res) => {
  try {
    await Job.findByIdAndDelete(req.params.id);
    await Promise.all([JobTracker.deleteMany({ job: req.params.id }), JobReport.deleteMany({ job: req.params.id })]);
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ success: false });
  }
};

// Manual verification: PUT /jobs/:id/status { status: "Active"|"Expired"|"Verification Needed", note }
exports.setStatus = async (req, res) => {
  try {
    const { status, note } = req.body || {};
    if (!Job.STATUSES.includes(status)) return res.status(400).json({ success: false, message: "Invalid status" });
    const job = await Job.findByIdAndUpdate(req.params.id, {
      $set: {
        status,
        "verification.lastVerifiedAt": new Date(),
        "verification.manuallyVerified": true,
        "verification.failureCount": 0,
        "verification.lastReason": note || `Manually set to ${status} by admin`,
      },
    }, { new: true });
    if (!job) return res.status(404).json({ success: false });
    await JobReport.updateMany({ job: job._id }, { resolved: true });
    res.json({ success: true, job });
  } catch (e) {
    res.status(500).json({ success: false });
  }
};

// Groups of jobs sharing the same (normalized) apply link
exports.duplicates = async (req, res) => {
  const groups = await Job.aggregate([
    { $group: { _id: "$linkKey", count: { $sum: 1 }, jobs: { $push: { _id: "$_id", title: "$title", company: "$company", createdAt: "$createdAt", status: "$status" } } } },
    { $match: { count: { $gt: 1 } } },
  ]);
  res.json({ success: true, groups });
};

// ---------- ADMIN: bulk posting (one pasted message -> many jobs) ----------
const linkKeyOf = (u) => require("crypto").createHash("md5").update(Job.normalizeLink(u)).digest("hex");

// Step 1: split the message and return a preview. Nothing is saved here.
exports.parse = async (req, res) => {
  try {
    const text = String(req.body.text || "").slice(0, 400000);
    if (text.trim().length < 20) return res.status(400).json({ success: false, message: "Paste the message first" });
    const out = parseJobs(text);
    const keys = out.jobs.map((j) => (j.applyLink ? linkKeyOf(j.applyLink) : null));
    const found = await Job.find({ linkKey: { $in: keys.filter(Boolean) } }).select("linkKey title company").lean();
    const known = new Map(found.map((f) => [f.linkKey, f]));
    const seen = new Set();
    out.jobs.forEach((j, i) => {
      const k = keys[i];
      if (k && known.has(k)) { j.existing = { title: known.get(k).title, company: known.get(k).company }; j.warnings.push("Already posted"); }
      else if (k && seen.has(k)) { j.dup = true; j.warnings.push("Repeated in this message"); }
      if (k) seen.add(k);
    });
    res.json({ success: true, ...out });
  } catch (e) {
    console.error(e);
    res.status(500).json({ success: false, message: "Could not read the message" });
  }
};

// Step 2: save the jobs the admin approved (the page sends them 10 at a time). Existing apply links are skipped.
exports.bulk = async (req, res) => {
  try {
    const items = Array.isArray(req.body.jobs) ? req.body.jobs.slice(0, 25) : [];
    const result = { created: 0, skipped: [], failed: [] };
    for (const it of items) {
      const data = cleanJob(it);
      if (!data.company) data.company = "Not mentioned";
      if (!data.title) data.title = `Openings at ${data.company}`;
      if (!httpUrl(data.applyLink)) { result.failed.push({ title: data.title, reason: "No valid apply link" }); continue; }
      if (await Job.exists({ linkKey: linkKeyOf(data.applyLink) })) { result.skipped.push({ title: data.title, reason: "Already posted" }); continue; }
      try { await new Job({ ...data, createdBy: uid(req) }).save(); result.created++; }
      catch (e) { result.failed.push({ title: data.title, reason: String(e.message).slice(0, 80) }); }
    }
    res.json({ success: true, ...result });
  } catch (e) {
    console.error(e);
    res.status(500).json({ success: false, message: "Could not save jobs" });
  }
};

// ---------- PUBLIC: unique visitor counter ----------
exports.visitorHit = async (req, res) => {
  try {
    const vid = String((req.body && req.body.vid) || "");
    if (/^[A-Za-z0-9-]{16,64}$/.test(vid)) {
      try { await Visitor.updateOne({ vid }, { $setOnInsert: { vid } }, { upsert: true }); }
      catch (e) { if (e.code !== 11000) throw e; } // two tabs at once: already counted
    }
    res.set("Cache-Control", "no-store");
    res.json({ success: true, count: await Visitor.countDocuments() });
  } catch (e) {
    res.status(500).json({ success: false });
  }
};

exports.visitorCount = async (req, res) => {
  try {
    res.set("Cache-Control", "no-store");
    res.json({ success: true, count: await Visitor.countDocuments() });
  } catch (e) {
    res.status(500).json({ success: false });
  }
};

// ---------- Jobs team access ----------
// Any logged-in user can ask "what is my role?" (the Jobs page uses it to show or hide the Dashboard button)
exports.staffMe = async (req, res) => {
  try { res.json({ success: true, role: await roleOf(req) }); }
  catch (e) { res.status(500).json({ success: false }); }
};

// Owner admin only
exports.managersList = async (req, res) => {
  const managers = await JobManager.find().sort({ createdAt: -1 }).lean();
  res.json({ success: true, managers });
};

exports.managersAdd = async (req, res) => {
  try {
    const email = String((req.body && req.body.email) || "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ success: false, message: "Enter a valid email" });
    const manager = await JobManager.findOneAndUpdate({ email }, { email, addedBy: String((req.user && req.user.email) || "") }, { new: true, upsert: true, setDefaultsOnInsert: true });
    res.json({ success: true, manager });
  } catch (e) {
    res.status(500).json({ success: false, message: "Could not add" });
  }
};

exports.managersRemove = async (req, res) => {
  if (!isId(req.params.mid)) return res.status(404).json({ success: false });
  await JobManager.findByIdAndDelete(req.params.mid);
  res.json({ success: true });
};
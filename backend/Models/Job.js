const mongoose = require("mongoose");
const crypto = require("crypto");

const TYPES = ["Internship", "Full-time", "Part-time"];
const MODES = ["Remote", "Hybrid", "On-site"];
// "Upcoming" is NOT stored: it is derived from openingDate > now (this is how scheduled publishing works).
const STATUSES = ["Active", "Expired", "Verification Needed"];

// Same job posted twice usually has the same link once tracking params are removed.
function normalizeLink(u = "") {
  try {
    const x = new URL(u.trim());
    [...x.searchParams.keys()].forEach((k) => /^(utm_|ref|source|fbclid|gclid)/i.test(k) && x.searchParams.delete(k));
    x.hash = "";
    return (x.hostname.toLowerCase() + x.pathname.replace(/\/+$/, "") + x.search).toLowerCase();
  } catch (e) {
    return u.trim().toLowerCase();
  }
}

const jobSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    company: { type: String, required: true, trim: true },
    companySlug: { type: String, index: true },
    companyLogo: { type: String, default: "" }, // URL (Cloudinary/Firebase Storage/etc.)
    description: { type: String, default: "" },
    applyLink: { type: String, required: true, trim: true },
    linkKey: { type: String, index: true }, // normalized link hash, used for duplicate detection

    type: { type: String, enum: TYPES, default: "Full-time" },
    workMode: { type: String, enum: MODES, default: "On-site" },
    locations: [{ type: String, trim: true }],
    skills: [{ type: String, trim: true }],

    salary: {
      min: Number,
      max: Number,
      period: { type: String, enum: ["month", "year"], default: "month" },
      currency: { type: String, default: "INR" },
      text: { type: String, default: "" }, // e.g. "₹25,000/month" or "Not disclosed"
      monthlyMax: Number, // computed, used for filtering
    },

    // Empty array = open to all
    eligibility: {
      batches: [Number],
      degrees: [String],
      branches: [String],
      minCgpa: Number,
      notes: { type: String, default: "" },
    },

    openingDate: { type: Date, default: Date.now, index: true }, // future date = Upcoming
    expiryDate: { type: Date, default: null }, // null = no deadline mentioned
    status: { type: String, enum: STATUSES, default: "Active", index: true },
    isPublished: { type: Boolean, default: true },

    verification: {
      lastCheckedAt: Date,
      lastVerifiedAt: Date, // last time we CONFIRMED the state (auto or manual)
      failureCount: { type: Number, default: 0 }, // consecutive failed checks (worker uses this)
      lastHttpStatus: Number,
      lastReason: { type: String, default: "" },
      manuallyVerified: { type: Boolean, default: false },
    },

    isReferral: { type: Boolean, default: false },
    referralInfo: { type: String, default: "" },

    views: { type: Number, default: 0 },
    saves: { type: Number, default: 0 },
    reportCount: { type: Number, default: 0 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "users" },
  },
  { timestamps: true }
);

jobSchema.index({ status: 1, openingDate: -1 });
jobSchema.index({ "eligibility.batches": 1 });
jobSchema.index({ title: "text", company: "text" });

jobSchema.pre("save", function (next) {
  this.companySlug = this.company.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  this.linkKey = crypto.createHash("md5").update(normalizeLink(this.applyLink)).digest("hex");
  const s = this.salary || {};
  const top = s.max ?? s.min;
  s.monthlyMax = top == null ? undefined : s.period === "year" ? Math.round(top / 12) : top;
  next();
});

const Job = mongoose.model("Job", jobSchema);
Job.TYPES = TYPES;
Job.MODES = MODES;
Job.STATUSES = STATUSES;
Job.normalizeLink = normalizeLink;
module.exports = Job;
const mongoose = require("mongoose");

const STAGES = ["Saved", "Applied", "Assessment", "Interview", "Selected", "Rejected"];

// One row per (student, job): bookmark + application stage + recently viewed
const jobTrackerSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "users", required: true },
    job: { type: mongoose.Schema.Types.ObjectId, ref: "Job", required: true },
    saved: { type: Boolean, default: false },
    status: { type: String, enum: [...STAGES, null], default: null },
    appliedAt: Date,
    lastViewedAt: Date,
    notes: { type: String, default: "" },
  },
  { timestamps: true }
);

jobTrackerSchema.index({ user: 1, job: 1 }, { unique: true });
jobTrackerSchema.index({ user: 1, lastViewedAt: -1 });

const JobTracker = mongoose.model("JobTracker", jobTrackerSchema);
JobTracker.STAGES = STAGES;
module.exports = JobTracker;
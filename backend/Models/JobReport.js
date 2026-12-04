const mongoose = require("mongoose");

const jobReportSchema = new mongoose.Schema(
  {
    job: { type: mongoose.Schema.Types.ObjectId, ref: "Job", required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "users", required: true },
    reason: { type: String, enum: ["Expired", "Fake", "Wrong details", "Other"], required: true },
    note: { type: String, default: "", maxlength: 500 },
    resolved: { type: Boolean, default: false },
  },
  { timestamps: true }
);

jobReportSchema.index({ job: 1, user: 1, reason: 1 }, { unique: true }); // one report per reason per student

module.exports = mongoose.model("JobReport", jobReportSchema);
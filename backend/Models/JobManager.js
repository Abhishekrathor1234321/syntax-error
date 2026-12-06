const mongoose = require("mongoose");

// Emails (besides the owner admin) that are allowed to add / edit jobs from the Jobs dashboard.
const jobManagerSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    addedBy: { type: String, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("JobManager", jobManagerSchema);
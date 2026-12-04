const mongoose = require("mongoose");

const studentProfileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "users", required: true, unique: true },
    name: { type: String, trim: true, default: "" },
    passingYear: Number,
    degree: { type: String, trim: true, default: "" },
    branch: { type: String, trim: true, default: "" },
    semester: Number,
    skills: [{ type: String, trim: true }],
    preferredLocations: [{ type: String, trim: true }],
  },
  { timestamps: true }
);

module.exports = mongoose.model("StudentProfile", studentProfileSchema);
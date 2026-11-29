const mongoose = require("mongoose");

const openingSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["Job", "Internship"], default: "Job" },
    company: { type: String, default: "", trim: true },
    title: { type: String, required: true, trim: true },
    message: { type: String, required: true }, // **bold** markdown-style text
    applyLink: { type: String, required: true, trim: true },
    likes: { type: Number, default: 0, min: 0 },
    notify: { type: Boolean, default: false },
  },
  { timestamps: true } // createdAt / updatedAt
);

module.exports = mongoose.model("Opening", openingSchema);
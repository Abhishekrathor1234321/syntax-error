const mongoose = require("mongoose");

// One row per unique browser. The browser makes a random id once and keeps it, so coming back 50 times still counts as 1.
const visitorSchema = new mongoose.Schema({ vid: { type: String, required: true, unique: true } }, { timestamps: true });

module.exports = mongoose.model("Visitor", visitorSchema);
const mongoose = require("mongoose");

const pushSubscriberSchema = new mongoose.Schema(
  { token: { type: String, required: true, unique: true } },
  { timestamps: true }
);

module.exports = mongoose.model("PushSubscriber", pushSubscriberSchema);
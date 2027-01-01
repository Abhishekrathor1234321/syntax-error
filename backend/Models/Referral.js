const mongoose = require("mongoose");

const Commission = mongoose.model("commissions", new mongoose.Schema({
  referrer: { type: mongoose.Schema.Types.ObjectId, ref: "users", required: true },
  buyerEmail: String,
  courseTitle: String,
  paymentId: { type: String, unique: true },
  amount: Number,
  commission: Number,
  status: { type: String, enum: ["pending", "approved", "on_hold", "rejected", "paid"], default: "pending" },
  paidAt: Date,
  paidUpi: String
}, { timestamps: true }));

const Setting = mongoose.model("referralsettings", new mongoose.Schema({
  enabled: { type: Boolean, default: false },
  percent: { type: Number, default: 10, min: 0, max: 50 },
  disabledCourses: [String]
}));

const getSettings = async () => (await Setting.findOne()) || Setting.create({});

async function createCommission({ aff, buyer, courseTitle, paymentId, amount }) {
  const s = await getSettings();
  if (!aff || !s.enabled || s.disabledCourses.includes(courseTitle)) return;
  const User = mongoose.model("users");
  const referrer = await User.findOne({ affCode: String(aff) });
  if (!referrer || String(referrer._id) === String(buyer._id)) return;
  await Commission.create({
    referrer: referrer._id, buyerEmail: buyer.email, courseTitle, paymentId, amount,
    commission: Math.round(amount * s.percent) / 100
  });
}

module.exports = { Commission, getSettings, createCommission };
const router = require("express").Router();
const Razorpay = require("razorpay");
const crypto = require("crypto");
const auth = require("../Middlewares/Auth");
const User = require("../Models/User");

const razorpay = new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });
const PRICE = { 1: 49, 2: 49, 3: 49, all: 99 };
const SALES_OPEN = true; // false = no new purchases

const safe = fn => (req, res) => fn(req, res).catch(e => {
  console.error("mock error:", e);
  res.status(500).json({ success: false, message: "Server error" });
});
const fail = (res, message) => res.status(400).json({ success: false, message });
const owned = async (id) => (await User.findById(id).select("mockTests").lean()).mockTests || [];

router.get("/me", auth, safe(async (req, res) => {
  res.json({ success: true, unlocked: await owned(req.user._id), open: SALES_OPEN });
}));

router.post("/order", auth, safe(async (req, res) => {
  const item = String(req.body.item);
  const have = await owned(req.user._id);
  if (!SALES_OPEN) return fail(res, "Coming soon");
  if (!PRICE[item] || have.includes(Number(item)) || (item === "all" && have.length)) return fail(res, "Not available");
  const order = await razorpay.orders.create({
    amount: PRICE[item] * 100, currency: "INR", receipt: `mock_${Date.now()}`,
    notes: { kind: "mock", item, userId: String(req.user._id) }
  });
  res.json({ success: true, order });
}));

router.post("/verify", auth, safe(async (req, res) => {
  const { razorpay_order_id: oid, razorpay_payment_id: pid, razorpay_signature: sig } = req.body;
  const expected = crypto.createHmac("sha256", process.env.RAZORPAY_KEY_SECRET).update(`${oid}|${pid}`).digest("hex");
  if (sig !== expected) return fail(res, "Payment verification failed");
  const order = await razorpay.orders.fetch(oid);
  const { kind, item, userId } = order.notes || {};
  if (kind !== "mock" || userId !== String(req.user._id)) return fail(res, "Order mismatch");
  await User.updateOne(
    { _id: req.user._id, "mockPayments.paymentId": { $ne: pid } },
    {
      $addToSet: { mockTests: { $each: item === "all" ? [1, 2, 3] : [Number(item)] } },
      $push: { mockPayments: { paymentId: pid, item, amount: order.amount / 100, paidAt: new Date() } }
    }
  );
  res.json({ success: true });
}));

module.exports = router;
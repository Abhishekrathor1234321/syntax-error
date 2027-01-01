const express = require('express');
const router = express.Router();
const Razorpay = require('razorpay');
const crypto = require('crypto');
const ensureAuthenticated = require('../Middlewares/Auth');
const UserModel = require('../Models/User');
const CouponModel = require('../Models/Coupon');
const { createCommission } = require('../Models/Referral');

const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET
});

// Course ki asli price SERVER par. Naya course ya price change ho to yahan update karo.
const PRICES = {
    "The Complete Data Structure & Algorithm Course 2026": 299,
    "Complete Aptitude Course 2026": 199,
    "The Complete TCS NQT Course 2026": 999,
    "The Complete Infosys Course 2026": 999,
    "Data Analytics Placement Ready Course With Projects": 499,
    "CS Fundamentals + GenAI Placement Ready Course": 299,
};

// Jis course page par coupon fix ho jaye (create-order mein couponCode bheje), uska naam yahan jodo
const SERVER_PRICED = ["The Complete TCS NQT Course 2026"];

// Coupon validate karke discount amount nikalne wala helper
// (security ke liye ye SERVER par hota hai, frontend par nahi — taaki koi tamper na kar sake)
async function validateAndApplyCoupon(couponCode, courseTitle, originalAmount) {
    const coupon = await CouponModel.findOne({ code: couponCode.toUpperCase() });

    if (!coupon) throw new Error('Invalid coupon code');
    if (!coupon.isActive) throw new Error('This coupon is not active yet');
    if (new Date() > new Date(coupon.expiryDate)) throw new Error('The coupon has expired');

    if (coupon.applicableTo === 'specific' && !coupon.courseTitles.includes(courseTitle)) {
        throw new Error('This coupon is not applicable to this course');
    }

    if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
        throw new Error('The coupon usage limit has been reached');
    }

    let discountAmount = (originalAmount * coupon.discountValue) / 100;
    if (discountAmount > originalAmount) discountAmount = originalAmount;

    const finalAmount = Math.round((originalAmount - discountAmount) * 100) / 100;

    return { finalAmount, discountAmount, couponCode: coupon.code };
}

// Payment success hone ke baad coupon ka usage count badhana
async function markCouponUsed(couponCode, userEmail) {
    const coupon = await CouponModel.findOne({ code: couponCode.toUpperCase() });
    if (!coupon) return;

    coupon.usedCount += 1;
    const userUsage = coupon.usedBy.find((u) => u.email === userEmail);
    if (userUsage) {
        userUsage.count += 1;
    } else {
        coupon.usedBy.push({ email: userEmail, count: 1 });
    }
    await coupon.save();
}

// Order create karo
router.post('/create-order', ensureAuthenticated, async (req, res) => {
    try {
        const { amount: clientAmount, courseTitle, couponCode } = req.body;

        const amount = SERVER_PRICED.includes(courseTitle) ? PRICES[courseTitle] : clientAmount;

        let finalAmount = amount;
        let discountAmount = 0;
        let appliedCoupon = null;

        if (couponCode) {
            try {
                const result = await validateAndApplyCoupon(couponCode, courseTitle, amount);
                finalAmount = result.finalAmount;
                discountAmount = result.discountAmount;
                appliedCoupon = result.couponCode;
            } catch (couponErr) {
                return res.status(400).json({ success: false, message: couponErr.message });
            }
        }

        const options = {
            amount: Math.round(finalAmount * 100), // Paise mein
            currency: "INR",
            receipt: `receipt_${Date.now()}`,
            notes: {
                courseTitle: courseTitle,
                userId: String(req.user._id),
                couponCode: appliedCoupon || ""
            }
        };
        const order = await razorpay.orders.create(options);

        res.status(200).json({
            success: true,
            order,
            finalAmount,
            discountAmount,
            appliedCoupon,
        });
    } catch (err) {
        console.error("create-order error:", err);
        const message = err?.error?.description || err.message || "An error occurred while creating the order";
        res.status(500).json({ success: false, message });
    }
});

// Payment verify karo
router.post('/verify-payment', ensureAuthenticated, async (req, res) => {
    try {
        const {
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature,
            courseTitle,
            ref,
            aff,
            couponCode,
        } = req.body;

        const body = razorpay_order_id + "|" + razorpay_payment_id;
        const expectedSignature = crypto
            .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
            .update(body.toString())
            .digest("hex");

        if (expectedSignature !== razorpay_signature) {
            return res.status(400).json({ success: false, message: "Payment verification failed!" });
        }

        // Amount aur course Razorpay ke order se lo, browser se nahi
        const order = await razorpay.orders.fetch(razorpay_order_id);
        const notes = order.notes || {};

        if (notes.kind) return res.status(400).json({ success: false, message: "Order mismatch" });

        // Deploy se pehle bane orders mein notes nahi honge, unhe sirf 1 ghante tak allow karo
        const isRecentOldOrder = !notes.userId && Date.now() / 1000 - order.created_at < 3600;

        if (notes.userId !== String(req.user._id) && !isRecentOldOrder) {
            return res.status(400).json({ success: false, message: "Order mismatch" });
        }

        const title = notes.courseTitle || courseTitle;
        const paidAmount = order.amount / 100;

        const result = await UserModel.updateOne(
            { _id: req.user._id, "purchasedCourses.paymentId": { $ne: razorpay_payment_id } },
            {
                $push: {
                    purchasedCourses: {
                        title,
                        amount: paidAmount,
                        ref: ref || "",
                        paymentId: razorpay_payment_id,
                        purchasedAt: new Date()
                    }
                }
            }
        );

        // Naye entry par hi coupon count aur commission (ek payment par ek hi baar)
        if (result.modifiedCount) {
            const usedCoupon = notes.couponCode || (SERVER_PRICED.includes(title) ? "" : couponCode);
            if (usedCoupon) {
                await markCouponUsed(usedCoupon, req.user.email);
            }

            try {
                await createCommission({
                    aff, buyer: req.user,
                    courseTitle: title,
                    paymentId: razorpay_payment_id,
                    amount: paidAmount
                });
            } catch (e) {
                console.error("commission error:", e.message);
            }
        }

        res.status(200).json({ success: true, message: "Payment verified!" });
    } catch (err) {
        console.error("verify-payment error:", err);
        res.status(500).json({ success: false, message: err.message });
    }
});

module.exports = router;
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { Resend } = require('resend');
const resend = new Resend(process.env.RESEND_API_KEY);
const UserModel = require("../Models/User");

// OTP Store (temporary)
const otpStore = {};

const crypto = require("crypto");
const { initializeApp, getApps } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
if (!getApps().length) initializeApp({ projectId: "syntax-error-2" });


const sendOtp = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Email is required"
      });
    }

    // Generate 6 digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // Store OTP with 10 minute expiry
    otpStore[email] = {
      otp,
      expiresAt: Date.now() + 10 * 60 * 1000
    };

    // Send OTP using Resend
    const { data, error } = await resend.emails.send({
      from: 'Syntax Error <noreply@syntaxerrorr.com>',
      to: [email],
      subject: 'Your Login OTP — Syntax Error',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; background: #0f172a; color: white; border-radius: 16px; padding: 32px;">
          
          <h2 style="color: #22c55e; margin-bottom: 8px;">
            Syntax Error
          </h2>

          <p style="color: #94a3b8; margin-bottom: 24px;">
            Your one-time login code
          </p>

          <div style="background: #1e293b; border-radius: 12px; padding: 24px; text-align: center; margin-bottom: 24px;">
            
            <p style="color: #94a3b8; font-size: 14px; margin-bottom: 8px;">
              Your OTP Code
            </p>

            <h1 style="color: #22c55e; font-size: 42px; letter-spacing: 8px; margin: 0;">
              ${otp}
            </h1>

          </div>

          <p style="color: #64748b; font-size: 13px;">
            This code expires in 
            <strong style="color: #94a3b8;">10 minutes</strong>.
          </p>

          <p style="color: #64748b; font-size: 13px;">
            If you didn't request this, please ignore this email.
          </p>

          <hr style="border: none; border-top: 1px solid #1e293b; margin: 24px 0;">

          <p style="color: #475569; font-size: 12px;">
            © 2026 Syntax Error. All rights reserved.
          </p>

        </div>
      `
    });

    // Check Resend error
    if (error) {
      console.error("RESEND ERROR:", error);

      return res.status(500).json({
        success: false,
        message: error.message || "Failed to send OTP"
      });
    }

    console.log("RESEND SUCCESS:", data);

    return res.status(200).json({
      success: true,
      message: "OTP sent successfully!"
    });

  } catch (err) {
    console.error("OTP send error:", err);

    return res.status(500).json({
      success: false,
      message: "Failed to send OTP"
    });
  }
};
// Verify OTP
const verifyOtp = async (req, res) => {
  try {
    const { email, otp , ref } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ success: false, message: "Email and OTP are required" });
    }

    const stored = otpStore[email];

    if (!stored) {
      return res.status(400).json({ success: false, message: "OTP not found. Please request again." });
    }

    if (Date.now() > stored.expiresAt) {
      delete otpStore[email];
      return res.status(400).json({ success: false, message: "OTP has expired. Please request again." });
    }

    if (stored.otp !== otp) {
        stored.attempts = (stored.attempts || 0) + 1;
if (stored.attempts >= 5) delete otpStore[email];
      return res.status(400).json({ success: false, message: "Invalid OTP. Please try again." });
    }

  

    // OTP correct — delete it
    delete otpStore[email];

    // Find or create user
    let user = await UserModel.findOne({ email });
    if (!user) {
      const name = email.split("@")[0];
      user = new UserModel({
        name,
        email,
          refCode: ref, 
        password: await bcrypt.hash(Math.random().toString(36), 10)
      });
      await user.save();
    }

    // Generate JWT
    const jwtToken = jwt.sign(
      { email: user.email, _id: user._id },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.status(200).json({
      success: true,
      message: "Login successful!",
      jwtToken,
      name: user.name,
      email: user.email
    });

  } catch (err) {
    console.error("OTP verify error:", err);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

const signup = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const user = await UserModel.findOne({ email });
    if (user) {
      return res.status(409).json({ message: 'User already exists, please login', success: false });
    }
    const userModel = new UserModel({ name, email, password });
    userModel.password = await bcrypt.hash(password, 10);
    await userModel.save();
    res.status(201).json({ message: "Signup successful", success: true });
  } catch (err) {
    res.status(500).json({ message: "Internal server error", success: false });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await UserModel.findOne({ email });
    const errorMsg = 'Invalid email or password';
    if (!user) {
      return res.status(403).json({ message: errorMsg, success: false });
    }
    const isPassEqual = await bcrypt.compare(password, user.password);
    if (!isPassEqual) {
      return res.status(403).json({ message: errorMsg, success: false });
    }
    const jwtToken = jwt.sign(
      { email: user.email, _id: user._id },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );
    res.status(200).json({
      message: "Login successful",
      success: true,
      jwtToken,
      email,
      name: user.name
    });
  } catch (err) {
    res.status(500).json({ message: "Internal server error", success: false });
  }
};

const googleLogin = async (req, res) => {
  try {
    const { idToken, ref } = req.body;
    const decoded = await getAuth().verifyIdToken(String(idToken || "")).catch(() => null);
    if (!decoded?.email || !decoded.email_verified || decoded.firebase?.sign_in_provider !== "google.com") {
      return res.status(401).json({ success: false, message: "Invalid Google login" });
    }

    const { email, name } = decoded;
    let user = await UserModel.findOne({ email });
    if (!user) {
      user = await UserModel.create({
        name: name || email.split("@")[0],
        email,
        refCode: ref || "",
        password: await bcrypt.hash(crypto.randomBytes(32).toString("hex"), 10)
      });
    }

    const jwtToken = jwt.sign({ email: user.email, _id: user._id }, process.env.JWT_SECRET, { expiresIn: "24h" });
    res.json({ success: true, jwtToken, name: user.name, email: user.email, message: "Google login successful" });
  } catch (err) {
    console.error("Google login error:", err);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};
module.exports = {
  signup,
  login,
  googleLogin,
  sendOtp,
  verifyOtp
};
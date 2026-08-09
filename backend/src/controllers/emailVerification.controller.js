import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import User from "../models/user.model.js";
import EmailOtp from "../models/emailOtp.model.js";
import { generateOtp, hashOtp, compareOtp } from "../utils/emailOtp.js";
import transporter from "../config/email.config.js";

// =====================================================
// SEND EMAIL OTP - only once if already verified
// =====================================================

export const sendEmailOtp = asyncHandler(async (req, res, next) => {
  const userId = req.user.id;
  const user = await User.findById(userId);
  if (!user) return next(new ApiError(404, "User not found"));

  if (user.emailVerified) {
    return res.status(200).json({
      success: true,
      alreadyVerified: true,
      message: "Email is already verified",
    });
  }

  const otp = generateOtp();
  const otpHash = await hashOtp(otp);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  await EmailOtp.deleteOne({ user: user._id });
  await EmailOtp.create({
    user: user._id,
    email: user.email,
    otpHash,
    expiresAt,
  });

  await transporter.sendMail({
    from: `"Kartify" <${process.env.EMAIL_USER}>`,
    to: user.email,
    subject: "Verify your email — Kartify OTP",
    html: `
      <div style="font-family: Inter, Helvetica, Arial, sans-serif; max-width:480px; margin:0 auto; background:#FFFFFF; border:1px solid #E5E5E5; border-radius:16px; overflow:hidden;">
        <div style="background:#111111; height:4px;"></div>
        <div style="padding:24px 28px; text-align:center; border-bottom:1px solid #F5F5F5;">
          <div style="display:inline-block; background:#111111; color:#FFF; font-size:11px; font-weight:800; letter-spacing:1px; padding:6px 12px; border-radius:999px;">KARTIFY • VERIFY</div>
          <h2 style="margin:14px 0 0; font-size:18px; font-weight:800; color:#111111;">Verify your email</h2>
          <p style="margin:6px 0 0; font-size:13px; color:#525252;">Hello ${user.name}, use this OTP to confirm your email.</p>
        </div>
        <div style="padding:28px; text-align:center;">
          <div style="font-size:11px; font-weight:700; letter-spacing:0.8px; color:#A3A3A3;">YOUR OTP</div>
          <div style="margin-top:10px; display:inline-block; background:#FAFAFA; border:1px dashed #D4D4D4; border-radius:12px; padding:14px 28px; font-size:28px; font-weight:800; letter-spacing:6px; color:#111111; font-family: monospace;">${otp}</div>
          <p style="margin:16px 0 0; font-size:11px; color:#A3A3A3;">Valid for 10 minutes • Don't share this code</p>
        </div>
      </div>
    `,
  });

  res.status(200).json({ success: true, message: "OTP sent to your email" });
});

// =====================================================
// VERIFY EMAIL OTP
// =====================================================

export const verifyEmailOtp = asyncHandler(async (req, res, next) => {
  const userId = req.user.id;
  const { otp } = req.body;
  if (!otp) return next(new ApiError(400, "OTP is required"));

  const user = await User.findById(userId);
  if (!user) return next(new ApiError(404, "User not found"));

  if (user.emailVerified) {
    return res.status(200).json({ success: true, alreadyVerified: true, message: "Email is already verified" });
  }

  const emailOtp = await EmailOtp.findOne({ user: userId });
  if (!emailOtp) return next(new ApiError(400, "OTP not found. Please request a new OTP"));

  if (emailOtp.expiresAt < new Date()) {
    await EmailOtp.deleteOne({ _id: emailOtp._id });
    return next(new ApiError(400, "OTP expired. Please request a new OTP"));
  }

  if (emailOtp.attempts >= 5) {
    await EmailOtp.deleteOne({ _id: emailOtp._id });
    return next(new ApiError(429, "Too many incorrect attempts. Request a new OTP"));
  }

  const validOtp = await compareOtp(String(otp), emailOtp.otpHash);
  if (!validOtp) {
    emailOtp.attempts += 1;
    await emailOtp.save();
    return next(new ApiError(400, "Invalid OTP"));
  }

  // Verified — mark user and clean OTP (only once)
  user.emailVerified = true;
  user.emailVerifiedAt = new Date();
  await user.save();
  await EmailOtp.deleteOne({ _id: emailOtp._id });

  res.status(200).json({ success: true, alreadyVerified: false, message: "Email verified successfully", emailVerified: true });
});

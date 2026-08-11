import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import User from "../models/user.model.js";
import EmailOtp from "../models/emailOtp.model.js";
import {
  generateOtp,
  hashOtp,
  compareOtp,
} from "../utils/emailOtp.js";
import transporter from "../config/email.config.js";

// =====================================================
// SEND EMAIL OTP
// =====================================================

export const sendEmailOtp = asyncHandler(async (req, res, next) => {
  const userId = req.user.id;

  const { purpose = "EMAIL_VERIFY" } = req.body;

  const allowedPurposes = [
    "EMAIL_VERIFY",
    "PASSWORD_CHANGE",
    "DELETE_ACCOUNT",
    "CHANGE_EMAIL",
  ];

  if (!allowedPurposes.includes(purpose)) {
    return next(new ApiError(400, "Invalid OTP purpose"));
  }

  const user = await User.findById(userId);

  if (!user) {
    return next(new ApiError(404, "User not found"));
  }

  // Only block OTP when actually verifying an already verified email.
  if (
    purpose === "EMAIL_VERIFY" &&
    user.emailVerified
  ) {
    return res.status(200).json({
      success: true,
      alreadyVerified: true,
      message: "Email is already verified",
    });
  }

  // Generate OTP
  const otp = generateOtp();

  // Hash OTP before storing
  const otpHash = await hashOtp(otp);

  // 10 minutes
  const expiresAt = new Date(
    Date.now() + 10 * 60 * 1000
  );

  // Remove previous OTP for this specific purpose
  await EmailOtp.deleteOne({
    user: user._id,
    purpose,
  });

  // Save OTP
  await EmailOtp.create({
    user: user._id,
    email: user.email,
    otpHash,
    purpose,
    expiresAt,
    attempts: 0,
  });

  // Email subject based on purpose
  const subjects = {
    EMAIL_VERIFY: "Verify your email — Kartify OTP",
    PASSWORD_CHANGE: "Password change verification — Kartify OTP",
    DELETE_ACCOUNT: "Account deletion verification — Kartify OTP",
    CHANGE_EMAIL: "Email change verification — Kartify OTP",
  };

  // Send email
  const info = await transporter.sendMail({
    from: `"Kartify Security" <${process.env.EMAIL_USER}>`,
    to: user.email,
    subject: subjects[purpose],

    html: `
      <div style="
        font-family: Inter, Helvetica, Arial, sans-serif;
        max-width:480px;
        margin:0 auto;
        background:#FFFFFF;
        border:1px solid #E5E5E5;
        border-radius:16px;
        overflow:hidden;
      ">

        <div style="
          background:#111111;
          height:4px;
        "></div>

        <div style="
          padding:24px 28px;
          text-align:center;
          border-bottom:1px solid #F5F5F5;
        ">

          <div style="
            display:inline-block;
            background:#111111;
            color:#FFF;
            font-size:11px;
            font-weight:800;
            letter-spacing:1px;
            padding:6px 12px;
            border-radius:999px;
          ">
            KARTIFY • SECURITY
          </div>

          <h2 style="
            margin:14px 0 0;
            font-size:18px;
            font-weight:800;
            color:#111111;
          ">
            Security Verification
          </h2>

          <p style="
            margin:6px 0 0;
            font-size:13px;
            color:#525252;
          ">
            Hello ${user.name},
          </p>

        </div>

        <div style="
          padding:28px;
          text-align:center;
        ">

          <div style="
            font-size:11px;
            font-weight:700;
            letter-spacing:0.8px;
            color:#A3A3A3;
          ">
            YOUR OTP
          </div>

          <div style="
            margin-top:10px;
            display:inline-block;
            background:#FAFAFA;
            border:1px dashed #D4D4D4;
            border-radius:12px;
            padding:14px 28px;
            font-size:28px;
            font-weight:800;
            letter-spacing:6px;
            color:#111111;
            font-family:monospace;
          ">
            ${otp}
          </div>

          <p style="
            margin:16px 0 0;
            font-size:11px;
            color:#A3A3A3;
          ">
            Valid for 10 minutes • Don't share this code
          </p>

        </div>

      </div>
    `,
  });

  console.log("=================================");
  console.log("✅ OTP EMAIL SENT");
  console.log("Purpose:", purpose);
  console.log("To:", user.email);
  console.log("Message ID:", info.messageId);
  console.log("=================================");

  res.status(200).json({
    success: true,
    message: "OTP sent to your email",
  });
});

// =====================================================
// VERIFY EMAIL OTP
// =====================================================

export const verifyEmailOtp = asyncHandler(async (req, res, next) => {
  const userId = req.user.id;

  const {
    otp,
    purpose = "EMAIL_VERIFY",
  } = req.body;

  if (!otp) {
    return next(
      new ApiError(400, "OTP is required")
    );
  }

  const allowedPurposes = [
    "EMAIL_VERIFY",
    "PASSWORD_CHANGE",
    "DELETE_ACCOUNT",
    "CHANGE_EMAIL",
  ];

  if (!allowedPurposes.includes(purpose)) {
    return next(
      new ApiError(400, "Invalid OTP purpose")
    );
  }

  const user = await User.findById(userId);

  if (!user) {
    return next(
      new ApiError(404, "User not found")
    );
  }

  // Find OTP for this specific purpose
  const emailOtp = await EmailOtp.findOne({
    user: userId,
    purpose,
  });

  if (!emailOtp) {
    return next(
      new ApiError(
        400,
        "OTP not found. Please request a new OTP"
      )
    );
  }

  // Check expiry
  if (emailOtp.expiresAt < new Date()) {
    await EmailOtp.deleteOne({
      _id: emailOtp._id,
    });

    return next(
      new ApiError(
        400,
        "OTP expired. Please request a new OTP"
      )
    );
  }

  // Check attempts
  if (emailOtp.attempts >= 5) {
    await EmailOtp.deleteOne({
      _id: emailOtp._id,
    });

    return next(
      new ApiError(
        429,
        "Too many incorrect attempts. Request a new OTP"
      )
    );
  }

  // Compare OTP
  const validOtp = await compareOtp(
    String(otp),
    emailOtp.otpHash
  );

  if (!validOtp) {
    emailOtp.attempts += 1;

    await emailOtp.save();

    return next(
      new ApiError(400, "Invalid OTP")
    );
  }

  // OTP is valid
  await EmailOtp.deleteOne({
    _id: emailOtp._id,
  });

  // Only EMAIL_VERIFY changes emailVerified
  if (purpose === "EMAIL_VERIFY") {
    user.emailVerified = true;
    user.emailVerifiedAt = new Date();

    await user.save();
  }

  res.status(200).json({
    success: true,
    message: "OTP verified successfully",
    purpose,
  });
});
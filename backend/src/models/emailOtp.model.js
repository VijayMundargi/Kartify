import mongoose from "mongoose";

const emailOtpSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },

    otpHash: {
      type: String,
      required: true,
    },

    purpose: {
      type: String,
      enum: [
        "EMAIL_VERIFY",
        "PASSWORD_CHANGE",
        "DELETE_ACCOUNT",
        "CHANGE_EMAIL",
      ],
      required: true,
      index: true,
    },

    expiresAt: {
      type: Date,
      required: true,
      index: true,
    },

    attempts: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Automatically delete expired OTP
emailOtpSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 }
);

// One active OTP per user + purpose
emailOtpSchema.index(
  { user: 1, purpose: 1 },
  { unique: true }
);

export default mongoose.model("EmailOtp", emailOtpSchema);
import bcrypt from "bcrypt";
import crypto from "crypto";

// 6-digit OTP, crypto secure
export const generateOtp = () => {
  // crypto.randomInt is better than Math.random
  const n = crypto.randomInt(100000, 1000000);
  return String(n);
};

export const hashOtp = async (otp) => {
  const saltRounds = 10;
  return bcrypt.hash(String(otp), saltRounds);
};

export const compareOtp = async (otp, hash) => {
  return bcrypt.compare(String(otp), hash);
};

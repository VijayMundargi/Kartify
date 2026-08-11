import bcrypt from "bcrypt";
import User from "../models/user.model.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { sendPasswordChangedEmail } from "../utils/emailService.js";

export const getProfile = asyncHandler(async (req, res, next) => {
  const userId = req.user._id || req.user.id;
  const user = await User.findById(userId).select("-password");
  if (!user) return next(new ApiError(404, "User not found"));
  res.status(200).json({ success: true, user });
});

export const updateProfile = asyncHandler(async (req, res, next) => {
  const userId = req.user._id || req.user.id;
  const { name, email } = req.body;
  const user = await User.findById(userId);
  if (!user) return next(new ApiError(404, "User not found"));

  if (email !== user.email) {
    const existingUser = await User.findOne({ email, _id: { $ne: userId } });
    if (existingUser) return next(new ApiError(409, "Email is already registered"));
  }

  user.name = name;
  user.email = email;
  await user.save();

  res.status(200).json({
    success: true,
    message: "Profile updated successfully",
    user: { _id: user._id, name: user.name, email: user.email, role: user.role },
  });
});

export const changePassword = asyncHandler(async (req, res, next) => {
  const userId = req.user._id || req.user.id;
  const { currentPassword, newPassword, confirmPassword } = req.body;

  if (!confirmPassword) return next(new ApiError(400, "Confirm password is required"));
  if (newPassword !== confirmPassword) return next(new ApiError(400, "New password and confirm password must match"));

  const user = await User.findById(userId).select("+password");
  if (!user) return next(new ApiError(404, "User not found"));

  const passwordMatch = await bcrypt.compare(currentPassword, user.password);
  if (!passwordMatch) return next(new ApiError(401, "Current password is incorrect"));

  const samePassword = await bcrypt.compare(newPassword, user.password);
  if (samePassword) return next(new ApiError(400, "New password must be different from current password"));

  user.password = await bcrypt.hash(newPassword, 12);
  await user.save();

  try {
    await sendPasswordChangedEmail(user, req);
  } catch (err) {
    console.error("Failed to send password change email:", err.message);
  }

  res.status(200).json({
    success: true,
    message: "Password changed successfully. Confirmation email sent.",
  });
});

export const deleteAccount = asyncHandler(async (req, res, next) => {
  const userId = req.user._id || req.user.id;
  const { password } = req.body;
  if (!password) return next(new ApiError(400, "Password is required"));

  const user = await User.findById(userId).select("+password");
  if (!user) return next(new ApiError(404, "User not found"));

  const validPassword = await bcrypt.compare(password, user.password);
  if (!validPassword) return next(new ApiError(401, "Incorrect password"));

  await User.findByIdAndDelete(userId);

  res.status(200).json({ success: true, message: "Account deleted successfully" });
});

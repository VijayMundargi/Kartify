import express from "express";

import {
  getProfile,
  updateProfile,
  changePassword,
  deleteAccount,
} from "../controllers/settings.controller.js";

import { isAuthenticated } from "../middlewares/auth.middleware.js";

import { validate } from "../middlewares/validate.middleware.js";

import {
  updateProfileSchema,
  changePasswordSchema,
} from "../schemas/settings.schema.js";

import {
  passwordLimiter,
} from "../middlewares/security.middleware.js";

const router = express.Router();


// ==========================================
// GET PROFILE
// ==========================================

router.get(
  "/profile",
  isAuthenticated,
  getProfile
);


// ==========================================
// UPDATE PROFILE
// ==========================================

router.put(
  "/profile",
  isAuthenticated,
  validate(updateProfileSchema),
  updateProfile
);


// ==========================================
// CHANGE PASSWORD
// ==========================================

router.put(
  "/password",
  isAuthenticated,
  passwordLimiter,
  validate(changePasswordSchema),
  changePassword
);


// ==========================================
// DELETE ACCOUNT
// ==========================================

router.delete(
  "/account",
  isAuthenticated,
  deleteAccount
);


export default router;
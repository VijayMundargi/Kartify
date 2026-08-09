import express from "express";
import { sendEmailOtp, verifyEmailOtp } from "../controllers/emailVerification.controller.js";
import { isAuthenticated } from "../middlewares/auth.middleware.js";

const router = express.Router();

router.post("/send-otp", isAuthenticated, sendEmailOtp);
router.post("/verify-otp", isAuthenticated, verifyEmailOtp);

export default router;

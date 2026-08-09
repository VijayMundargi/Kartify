import express from "express";

import {
  createRazorpayOrder,
  verifyRazorpayPayment,
} from "../controllers/payment.controller.js";  

import { isAuthenticated } from "../middlewares/auth.middleware.js";

const router = express.Router();

router.post(
  "/create-order",
  isAuthenticated,
  createRazorpayOrder
);

router.post(
  "/verify",
  isAuthenticated,
  verifyRazorpayPayment
);

export default router;
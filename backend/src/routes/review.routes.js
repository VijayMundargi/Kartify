import express from "express";

import {
  createReview,
  getProductReviews,
  updateReview,
  deleteReview,
} from "../controllers/review.controller.js";

import { isAuthenticated } from "../middlewares/auth.middleware.js";

const router = express.Router();

// Get reviews for product
router.get(
  "/product/:productId",
  getProductReviews
);

// Create review
router.post(
  "/",
  isAuthenticated,
  createReview
);

// Update own review
router.put(
  "/:id",
  isAuthenticated,
  updateReview
);

// Delete own review
router.delete(
  "/:id",
  isAuthenticated,
  deleteReview
);

export default router;
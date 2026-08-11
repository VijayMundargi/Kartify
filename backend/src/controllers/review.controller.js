import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";

import Review from "../models/review.model.js";
import Product from "../models/product.model.js";
import Order from "../models/order.model.js";

// ==========================================
// CREATE REVIEW
// ==========================================

export const createReview = asyncHandler(async (req, res, next) => {
  const { productId, rating, comment } = req.body;

  const userId = req.user.id || req.user._id;

  // ------------------------------------------
  // Validate input
  // ------------------------------------------

  if (!productId) {
    return next(new ApiError(400, "Product ID is required"));
  }

  if (!rating) {
    return next(new ApiError(400, "Rating is required"));
  }

  if (!comment || !comment.trim()) {
    return next(new ApiError(400, "Comment is required"));
  }

  if (rating < 1 || rating > 5) {
    return next(
      new ApiError(400, "Rating must be between 1 and 5")
    );
  }

  // ------------------------------------------
  // Check product
  // ------------------------------------------

  const product = await Product.findById(productId);

  if (!product) {
    return next(new ApiError(404, "Product not found"));
  }

  // ------------------------------------------
  // Check if user already reviewed
  // ------------------------------------------

  const existingReview = await Review.findOne({
    product: productId,
    user: userId,
  });

  if (existingReview) {
    return next(
      new ApiError(
        409,
        "You have already reviewed this product"
      )
    );
  }

  // ------------------------------------------
  // Check verified purchase
  // ------------------------------------------

  const purchased = await Order.findOne({
    user: userId,
    "items.product": productId,
    orderStatus: "Delivered",
    paymentStatus: "Paid",
  });

  if (!purchased) {
    return next(
      new ApiError(
        403,
        "You can review only products you have purchased and received"
      )
    );
  }

  // ------------------------------------------
  // Create review
  // ------------------------------------------

  const review = await Review.create({
    product: productId,
    user: userId,
    rating: Number(rating),
    comment: comment.trim(),
    verifiedPurchase: true,
    status: "Approved",
  });

  // ------------------------------------------
  // Recalculate product rating
  // ------------------------------------------

  const stats = await Review.aggregate([
    {
      $match: {
        product: product._id,
        status: "Approved",
      },
    },
    {
      $group: {
        _id: "$product",
        averageRating: {
          $avg: "$rating",
        },
        totalReviews: {
          $sum: 1,
        },
      },
    },
  ]);

  if (stats.length > 0) {
    product.rating.average = Number(
      stats[0].averageRating.toFixed(1)
    );

    product.rating.count = stats[0].totalReviews;
  } else {
    product.rating.average = 0;
    product.rating.count = 0;
  }

  await product.save();

  const populatedReview = await Review.findById(review._id)
    .populate("user", "name")
    .populate("product", "name");

  res.status(201).json({
    success: true,
    message: "Review submitted successfully",
    review: populatedReview,
  });
});

// ==========================================
// GET PRODUCT REVIEWS
// ==========================================

export const getProductReviews = asyncHandler(
  async (req, res) => {
    const { productId } = req.params;

    const reviews = await Review.find({
      product: productId,
      status: "Approved",
    })
      .populate("user", "name")
      .sort({ createdAt: -1 });

    const stats = await Review.aggregate([
      {
        $match: {
          product: new Product.base.Types.ObjectId(productId),
          status: "Approved",
        },
      },
      {
        $group: {
          _id: "$product",
          averageRating: {
            $avg: "$rating",
          },
          totalReviews: {
            $sum: 1,
          },
        },
      },
    ]);

    res.status(200).json({
      success: true,
      reviews,
      rating: {
        average:
          stats.length > 0
            ? Number(stats[0].averageRating.toFixed(1))
            : 0,

        count:
          stats.length > 0
            ? stats[0].totalReviews
            : 0,
      },
    });
  }
);

// ==========================================
// UPDATE REVIEW
// ==========================================

export const updateReview = asyncHandler(
  async (req, res, next) => {
    const { rating, comment } = req.body;

    const userId = req.user.id || req.user._id;

    const review = await Review.findById(req.params.id);

    if (!review) {
      return next(new ApiError(404, "Review not found"));
    }

    if (review.user.toString() !== userId.toString()) {
      return next(
        new ApiError(403, "You can update only your own review")
      );
    }

    if (rating !== undefined) {
      if (rating < 1 || rating > 5) {
        return next(
          new ApiError(400, "Rating must be between 1 and 5")
        );
      }

      review.rating = Number(rating);
    }

    if (comment !== undefined) {
      review.comment = comment.trim();
    }

    await review.save();

    await recalculateProductRating(review.product);

    res.status(200).json({
      success: true,
      message: "Review updated successfully",
      review,
    });
  }
);

// ==========================================
// DELETE REVIEW
// ==========================================

export const deleteReview = asyncHandler(
  async (req, res, next) => {
    const userId = req.user.id || req.user._id;

    const review = await Review.findById(req.params.id);

    if (!review) {
      return next(new ApiError(404, "Review not found"));
    }

    if (review.user.toString() !== userId.toString()) {
      return next(
        new ApiError(403, "You can delete only your own review")
      );
    }

    const productId = review.product;

    await review.deleteOne();

    await recalculateProductRating(productId);

    res.status(200).json({
      success: true,
      message: "Review deleted successfully",
    });
  }
);

// ==========================================
// RECALCULATE PRODUCT RATING
// ==========================================

const recalculateProductRating = async (productId) => {
  const stats = await Review.aggregate([
    {
      $match: {
        product: productId,
        status: "Approved",
      },
    },
    {
      $group: {
        _id: "$product",
        averageRating: {
          $avg: "$rating",
        },
        totalReviews: {
          $sum: 1,
        },
      },
    },
  ]);

  const product = await Product.findById(productId);

  if (!product) return;

  if (stats.length === 0) {
    product.rating.average = 0;
    product.rating.count = 0;
  } else {
    product.rating.average = Number(
      stats[0].averageRating.toFixed(1)
    );

    product.rating.count = stats[0].totalReviews;
  }

  await product.save();
};
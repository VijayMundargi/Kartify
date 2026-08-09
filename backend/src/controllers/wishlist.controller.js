import userModel from "../models/user.model.js";
import Product from "../models/product.model.js";
import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import mongoose from "mongoose";

// ======================================================
// TOGGLE WISHLIST
// ======================================================

export const toggleWishlist = asyncHandler(async (req, res, next) => {
  const { productId } = req.params;

  // Validate product ID
  if (!mongoose.Types.ObjectId.isValid(productId)) {
    return next(new ApiError(400, "Invalid product ID"));
  }

  // Find user
  const user = await userModel.findById(req.user.id);

  if (!user) {
    return next(new ApiError(404, "User not found"));
  }

  // Find product
  const product = await Product.findById(productId);

  if (!product) {
    return next(new ApiError(404, "Product not found"));
  }

  // Check if product already exists in wishlist
  const alreadyExists = (user.wishlist || []).some(
    (id) => String(id) === String(productId)
  );

  // ======================================================
  // REMOVE
  // ======================================================

  if (alreadyExists) {
    await userModel.findByIdAndUpdate(
      req.user.id,
      {
        $pull: {
          wishlist: new mongoose.Types.ObjectId(productId),
        },
      },
      {
        new: true,
      }
    );

    return res.status(200).json({
      success: true,
      message: "Product removed from wishlist",
      isWishlisted: false,
    });
  }

  // ======================================================
  // ADD
  // ======================================================

  await userModel.findByIdAndUpdate(
    req.user.id,
    {
      $addToSet: {
        wishlist: new mongoose.Types.ObjectId(productId),
      },
    },
    {
      new: true,
    }
  );

  return res.status(200).json({
    success: true,
    message: "Product added to wishlist",
    isWishlisted: true,
  });
});

// ======================================================
// GET WISHLIST
// ======================================================

export const getWishlist = asyncHandler(async (req, res, next) => {
  const user = await userModel.findById(req.user.id);

  if (!user) {
    return next(new ApiError(404, "User not found"));
  }

  if (!user.wishlist || user.wishlist.length === 0) {
    return res.status(200).json({
      success: true,
      wishlist: [],
    });
  }

  const products = await Product.find({
    _id: {
      $in: user.wishlist,
    },
  });

  return res.status(200).json({
    success: true,
    wishlist: products,
  });
});
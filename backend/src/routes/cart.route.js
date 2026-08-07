import express from "express";
import {
  addToCart,
  clearCart,
  getCart,
  removeCartItem,
  updateCartQuantity,
} from "../controllers/cart.controller.js";

import {
  isAuthenticated,
} from "../middlewares/auth.middleware.js";

const router = express.Router();

// Add item to cart
router.post("/cart/add", isAuthenticated, addToCart);

// Get logged-in user's cart
router.get("/cart", isAuthenticated, getCart);

// Update product quantity
router.put("/cart/:productId", isAuthenticated, updateCartQuantity);

// Remove a single item
router.delete("/cart/:productId", isAuthenticated, removeCartItem);

// Clear entire cart
router.delete("/cart", isAuthenticated, clearCart);



export default router;
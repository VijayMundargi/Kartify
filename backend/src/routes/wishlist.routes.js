import express from "express";
import { isAuthenticated } from "../middlewares/auth.middleware.js";
import {
  toggleWishlist,
  getWishlist,
} from "../controllers/wishlist.controller.js";



const router = express.Router();

router.get("/", isAuthenticated, getWishlist);

router.put("/:productId", isAuthenticated, toggleWishlist);

export default router;
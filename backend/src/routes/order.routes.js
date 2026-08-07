import express from "express";
import {
  createOrder,
  getAllOrders,
  updateOrderStatus,getMyOrders,cancelOrder
} from "../controllers/order.controller.js";

import {
  isAuthenticated,
  authorizeRoles,
} from "../middlewares/auth.middleware.js";

const router = express.Router();

router.post(
  "/create",
  isAuthenticated,
  createOrder
);

router.get(
  "/admin/orders",
  isAuthenticated,
  authorizeRoles("admin"),
  getAllOrders
);

router.put(
  "/admin/orders/:id",
  isAuthenticated,
  authorizeRoles("admin"),
  updateOrderStatus
);

router.get(
  "/my-orders",
  isAuthenticated,
  getMyOrders
);

router.put(
  "/cancel/:id",
  isAuthenticated,
  cancelOrder
);

export default router;
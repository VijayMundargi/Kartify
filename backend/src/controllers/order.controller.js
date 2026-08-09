import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import Order from "../models/order.model.js";
import Cart from "../models/cart.model.js";
import User from "../models/user.model.js";
import Product from "../models/product.model.js";
import { sendInvoiceEmail } from "../utils/emailService.js";

/**
 * ==========================================
 * CREATE ORDER
 * ==========================================
 */
export const createOrder = asyncHandler(async (req, res, next) => {
  const { shippingAddress, paymentMethod, customerEmail: bodyEmail } = req.body;

  if (!shippingAddress) {
    return next(new ApiError(400, "Shipping address is required"));
  }

  const user = await User.findById(req.user.id);
  if (!user) {
    return next(new ApiError(404, "User not found"));
  }

  const rawEmail = bodyEmail?.trim() || user.email?.trim();
  const customerEmail = rawEmail ? rawEmail.toLowerCase() : null;
  if (!customerEmail) {
    return next(new ApiError(400, "Customer email is required"));
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(customerEmail)) {
    return next(new ApiError(400, "Invalid customer email"));
  }

  const cart = await Cart.findOne({ user: req.user.id }).populate("items.product");
  if (!cart || cart.items.length === 0) {
    return next(new ApiError(400, "Cart is empty"));
  }

  let subtotal = 0;
  const orderItems = [];

  for (const item of cart.items) {
    const product = item.product;
    if (!product) return next(new ApiError(404, "Product not found"));
    if (product.stock < item.quantity) {
      return next(new ApiError(400, `${product.name} has only ${product.stock} items remaining`));
    }
    subtotal += Number(product.price) * Number(item.quantity);
    orderItems.push({ product: product._id, quantity: item.quantity, price: product.price });
    product.stock -= item.quantity;
    await product.save();
  }

  const order = await Order.create({
    user: req.user.id,
    customerEmail,
    items: orderItems,
    shippingAddress,
    paymentMethod,
    paymentStatus: "Pending",
    razorpayOrderId: null,
    razorpayPaymentId: null,
    razorpaySignature: null,
    orderStatus: "Pending",
    subtotal,
    shippingCharge: 0,
    totalAmount: subtotal,
  });

  const addressExists = user.addresses.some(
    (address) => address.addressLine1 === shippingAddress.addressLine1 && address.postalCode === shippingAddress.postalCode
  );
  if (!addressExists) {
    user.addresses.push({ ...shippingAddress, isDefault: user.addresses.length === 0 });
    await user.save();
  }

  cart.items = [];
  await cart.save();

  const populatedOrder = await Order.findById(order._id)
    .populate("user", "name email")
    .populate("items.product", "name price images");

  // Send invoice for COD as well (don't block order if email fails)
  try {
    await sendInvoiceEmail(populatedOrder);
  } catch (emailErr) {
    console.error("Failed to send invoice email:", emailErr.message);
  }

  res.status(201).json({ success: true, message: "Order placed successfully", order: populatedOrder });
});

/**
 * ==========================================
 * GET ALL ORDERS - ADMIN
 * ==========================================
 */
export const getAllOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find()
    .populate("user", "name email")
    .populate("items.product", "name price images")
    .sort({ createdAt: -1 });

  res.status(200).json({ success: true, orders });
});

/**
 * ==========================================
 * UPDATE ORDER STATUS - ADMIN
 * ==========================================
 */
export const updateOrderStatus = asyncHandler(async (req, res, next) => {
  const { orderStatus } = req.body;
  const allowedStatuses = ["Pending", "Confirmed", "Processing", "Shipped", "Delivered", "Cancelled"];
  if (!allowedStatuses.includes(orderStatus)) {
    return next(new ApiError(400, "Invalid order status"));
  }
  const order = await Order.findById(req.params.id);
  if (!order) return next(new ApiError(404, "Order not found"));
  order.orderStatus = orderStatus;
  await order.save();
  res.status(200).json({ success: true, message: "Order updated successfully", order });
});

/**
 * ==========================================
 * GET MY ORDERS
 * ==========================================
 */
export const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user.id })
    .populate("user", "name email")
    .populate("items.product", "name price images")
    .sort({ createdAt: -1 });

  res.status(200).json({ success: true, orders });
});

/**
 * ==========================================
 * CANCEL ORDER
 * ==========================================
 */
export const cancelOrder = asyncHandler(async (req, res, next) => {
  const order = await Order.findById(req.params.id).populate("items.product");
  if (!order) return next(new ApiError(404, "Order not found"));
  if (order.user.toString() !== req.user.id) return next(new ApiError(403, "Unauthorized"));
  if (order.orderStatus !== "Pending" && order.orderStatus !== "Confirmed") {
    return next(new ApiError(400, "This order can no longer be cancelled"));
  }
  for (const item of order.items) {
    if (item.product) {
      item.product.stock += item.quantity;
      await item.product.save();
    }
  }
  order.orderStatus = "Cancelled";
  await order.save();
  res.status(200).json({ success: true, message: "Order cancelled successfully", order });
});

import crypto from "crypto";
import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";

import razorpay from "../config/razorpay.config.js";

import Cart from "../models/cart.model.js";
import User from "../models/user.model.js";
import Order from "../models/order.model.js";
import { sendInvoiceEmail } from "../utils/emailService.js";

// =====================================================
// CREATE RAZORPAY ORDER
// =====================================================

export const createRazorpayOrder = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user.id);
  if (!user) return next(new ApiError(404, "User not found"));

  const cart = await Cart.findOne({ user: req.user.id }).populate("items.product");
  if (!cart || cart.items.length === 0) return next(new ApiError(400, "Cart is empty"));

  let subtotal = 0;
  for (const item of cart.items) {
    if (!item.product) return next(new ApiError(404, "Product not found"));
    if (item.product.stock < item.quantity) {
      return next(new ApiError(400, `${item.product.name} has only ${item.product.stock} items remaining`));
    }
    subtotal += item.product.price * item.quantity;
  }

  const shippingCharge = 0;
  const totalAmount = subtotal + shippingCharge;
  const amountInPaise = Math.round(totalAmount * 100);

  const razorpayOrder = await razorpay.orders.create({
    amount: amountInPaise,
    currency: "INR",
    receipt: `receipt_${Date.now()}`,
  });

  return res.status(200).json({
    success: true,
    message: "Razorpay order created",
    razorpayOrder: {
      id: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
    },
    subtotal,
    shippingCharge,
    totalAmount,
  });
});

// =====================================================
// VERIFY RAZORPAY PAYMENT + CREATE ORDER
// =====================================================

export const verifyRazorpayPayment = asyncHandler(async (req, res, next) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, shippingAddress, customerEmail: bodyEmail } = req.body;

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return next(new ApiError(400, "Payment details are missing"));
  }
  if (!shippingAddress) {
    return next(new ApiError(400, "Shipping address is required"));
  }

  // Verify signature
  const body = razorpay_order_id + "|" + razorpay_payment_id;
  const expectedSignature = crypto.createHmac("sha256", process.env.RAZORPAY_KEY_SECRET).update(body).digest("hex");
  if (expectedSignature !== razorpay_signature) {
    return next(new ApiError(400, "Invalid payment signature"));
  }

  const user = await User.findById(req.user.id);
  if (!user) return next(new ApiError(404, "User not found"));

  // FIX: Resolve customerEmail (frontend now sends it, fallback to DB)
  const rawEmail = bodyEmail?.trim() || user.email?.trim();
  const customerEmail = rawEmail ? rawEmail.toLowerCase() : null;
  if (!customerEmail) return next(new ApiError(400, "Customer email is required"));
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
    return next(new ApiError(400, "Invalid customer email"));
  }

  const cart = await Cart.findOne({ user: req.user.id }).populate("items.product");
  if (!cart || cart.items.length === 0) return next(new ApiError(400, "Cart is empty"));

  let subtotal = 0;
  const orderItems = [];
  for (const item of cart.items) {
    const product = item.product;
    if (!product) return next(new ApiError(404, "Product not found"));
    if (product.stock < item.quantity) {
      return next(new ApiError(400, `${product.name} has only ${product.stock} items remaining`));
    }
    subtotal += product.price * item.quantity;
    orderItems.push({ product: product._id, quantity: item.quantity, price: product.price });
  }

  const shippingCharge = 0;
  const totalAmount = subtotal + shippingCharge;

  // CREATE ORDER - now includes customerEmail to pass validation
  const order = await Order.create({
    user: req.user.id,
    customerEmail,
    items: orderItems,
    shippingAddress,
    paymentMethod: "CARD",
    paymentStatus: "Paid",
    razorpayOrderId: razorpay_order_id,
    razorpayPaymentId: razorpay_payment_id,
    razorpaySignature: razorpay_signature,
    subtotal,
    shippingCharge,
    totalAmount,
    orderStatus: "Confirmed",
  });

  for (const item of cart.items) {
    const product = item.product;
    product.stock -= item.quantity;
    await product.save();
  }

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

  // Send invoice email (non-blocking - don't fail order if email fails)
  try {
    await sendInvoiceEmail(populatedOrder);
  } catch (emailErr) {
    console.error("Failed to send invoice email:", emailErr.message);
  }

  return res.status(200).json({
    success: true,
    message: "Payment verified and order created",
    order: populatedOrder,
  });
});

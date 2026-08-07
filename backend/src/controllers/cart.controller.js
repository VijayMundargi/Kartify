import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";

import Cart from "../models/cart.model.js";
import Product from "../models/product.model.js";



export const addToCart = asyncHandler(async (req, res, next) => {
    const { productId, quantity = 1 } = req.body;

    if (!productId) {
        return next(new ApiError(400, "Product ID is required"));
    }

    const product = await Product.findById(productId);

    if (!product) {
        return next(new ApiError(404, "Product not found"));
    }

    if (product.stock <= 0) {
        return next(new ApiError(400, "Product is out of stock"));
    }

    let cart = await Cart.findOne({
        user: req.user.id,
    });

    if (!cart) {
        cart = await Cart.create({
            user: req.user.id,
            items: [],
        });
    }

    const existingItem = cart.items.find(
        (item) => item.product.toString() === productId
    );

    if (existingItem) {
        existingItem.quantity += quantity;
    } else {
        cart.items.push({
            product: productId,
            quantity,
        });
    }

    await cart.save();

    const updatedCart = await Cart.findById(cart._id).populate(
        "items.product"
    );

    res.status(200).json({
        success: true,
        message: "Product added to cart",
        cart: updatedCart,
    });
});



export const getCart = asyncHandler(async (req, res) => {
    const cart = await Cart.findOne({
        user: req.user.id,
    }).populate("items.product");

    res.status(200).json({
        success: true,
        cart: cart || { items: [] },
    });
});



export const updateCartQuantity = asyncHandler(async (req, res, next) => {
    const { productId } = req.params;
    const { quantity } = req.body;

    if (quantity < 1) {
        return next(
            new ApiError(400, "Quantity must be at least 1")
        );
    }

    const cart = await Cart.findOne({
        user: req.user.id,
    });

    if (!cart) {
        return next(new ApiError(404, "Cart not found"));
    }

    const item = cart.items.find(
        (item) => item.product.toString() === productId
    );

    if (!item) {
        return next(new ApiError(404, "Product not found in cart"));
    }

    item.quantity = quantity;

    await cart.save();

    const updatedCart = await Cart.findById(cart._id).populate(
        "items.product"
    );

    res.status(200).json({
        success: true,
        message: "Cart updated successfully",
        cart: updatedCart,
    });
});



export const removeCartItem = asyncHandler(async (req, res, next) => {
    const { productId } = req.params;

    const cart = await Cart.findOne({
        user: req.user.id,
    });

    if (!cart) {
        return next(new ApiError(404, "Cart not found"));
    }

    cart.items = cart.items.filter(
        (item) => item.product.toString() !== productId
    );

    await cart.save();

    const updatedCart = await Cart.findById(cart._id).populate(
        "items.product"
    );

    res.status(200).json({
        success: true,
        message: "Product removed from cart",
        cart: updatedCart,
    });
});



export const clearCart = asyncHandler(async (req, res, next) => {
    const cart = await Cart.findOne({
        user: req.user.id,
    });

    if (!cart) {
        return next(new ApiError(404, "Cart not found"));
    }

    cart.items = [];

    await cart.save();

    res.status(200).json({
        success: true,
        message: "Cart cleared successfully",
    });
});
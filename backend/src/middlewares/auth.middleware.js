import jwt from "jsonwebtoken";
import userModel from "../models/user.model.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { ENV } from "../config/env.config.js";
import redisClient from "../config/redis.config.js";

export const isAuthenticated = asyncHandler(async (req, res, next) => {

    const authHeader = req.headers.authorization;

   

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        throw new ApiError(401, "Please Login!");
    }

    const token = authHeader.split(" ")[1];

    // Check Redis blacklist
    const blacklisted = await redisClient.get(token);

    if (blacklisted) {
        throw new ApiError(401, "Token has been revoked");
    }

    const decoded = jwt.verify(token, ENV.JWT_SECRET);
    

    const user = await userModel.findById(decoded.id);

    if (!user) {
        throw new ApiError(401, "User not found");
    }

    req.user = user;
    req.token = token;

    next();
});

export const authorizeRoles = (...roles) => {
    return (req, res, next) => {
        if (!roles.includes(req.user.role)) {
            return next(new ApiError(403, "Access denied"));
        }
        next();
    };
};
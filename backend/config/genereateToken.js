import jwt from "jsonwebtoken";
import { ENV } from "./env.config.js";

const generateToken = (userId) => {
    return jwt.sign(
        {
            id: userId,
        },
        ENV.JWT_SECRET,
        {
            expiresIn: process.env.JWT_EXPIRE || "7d",
        }
    );
};

export default generateToken;
import mongoose from "mongoose";
import { ENV } from "../config/env.config.js";

export const connectDb = async() => {
    try {
        await mongoose.connect(ENV.MONGO_URI)
        console.log("Database connected succefully");
        
    } catch (error) {
        console.log(`Database connection failed!`, error);
        
    }
}
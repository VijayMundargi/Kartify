import dotenv from "dotenv"
dotenv.config();
export const ENV = {
    PORT: process.env.PORT,
    MONGO_URI: process.env.MONGO_URI,
    JWT_SECREAT: process.env.JWT_SECREAT
}
import express, { urlencoded } from 'express'
import errorMiddleware from './middlewares/error.middleware.js';
import authRoute from './routes/auth.route.js';
import cors from "cors"
import helmet from "helmet"
import mongoSanitize from "express-mongo-sanitize";
const app = express();


const corsOptions = {
  origin: 'http://localhost:5173',
  credentials: true, 
  optionSuccessStatus: 204
};

app.use(cors(corsOptions))
app.use(helmet());



app.use(express.json())
app.use(express.urlencoded({extended: true}))



app.use("/api/auth/",authRoute)

import productRoute from "./routes/product.route.js"
app.use("/api/product",productRoute)

import cartRoute from "./routes/cart.route.js"
app.use("/api",cartRoute)

import orderRoutes from "./routes/order.routes.js";
app.use("/api/order", orderRoutes);

import wishlistRoutes from "./routes/wishlist.routes.js"
app.use("/api/wishlist", wishlistRoutes);

import paymentRoutes from "./routes/payment.routes.js";
app.use("/api/payment", paymentRoutes);

import emailVerificationRoutes from "./routes/emailVerification.routes.js";
app.use("/api/email-verification",emailVerificationRoutes);

import settingsRoutes from "./routes/settings.routes.js";

app.use("/api/settings", settingsRoutes);

import reviewRoutes from "./routes/review.routes.js";

app.use("/api/reviews", reviewRoutes);


app.use(errorMiddleware);

export default app;
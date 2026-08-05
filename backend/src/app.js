import express, { urlencoded } from 'express'
import errorMiddleware from './middlewares/error.middleware.js';
import authRoute from './routes/auth.route.js';
import cors from "cors"
const app = express();


const corsOptions = {
  origin: 'http://localhost:5173',
  credentials: true, // Optional: include if sending cookies/auth tokens
  optionSuccessStatus: 204
};

app.use(cors(corsOptions))

app.use(express.json())
app.use(express.urlencoded({extended: true}))

app.use(errorMiddleware);

app.use("/api/auth/",authRoute)

import productRoute from "./routes/product.route.js"
app.use("/api/product",productRoute)

export default app;
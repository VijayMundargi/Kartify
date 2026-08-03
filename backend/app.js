import express, { urlencoded } from 'express'
import {errorHandler} from './middlewares/error.middleware.js';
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

app.use(errorHandler);

app.use("/api/auth/",authRoute)

export default app;
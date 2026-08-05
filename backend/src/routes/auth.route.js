import { getMyProfile, loginUser, logoutUser, registerUser } from "../controllers/auth.controller.js"
import express from "express"
import { isAuthenticated } from "../middlewares/auth.middleware.js"
import validate from "../middlewares/validate.js";
import { registerSchema, loginSchema } from "../validation/user.validate.js"

const router = express.Router();

router.post("/register",validate(registerSchema), registerUser);

router.post("/login",validate(loginSchema), loginUser);

router.get("/logout",isAuthenticated, logoutUser);

router.get("/me",isAuthenticated,getMyProfile)


export default router


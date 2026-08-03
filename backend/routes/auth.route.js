import { getMyProfile, loginUser, logoutUser, registerUser } from "../controllers/auth.controller.js"
import express from "express"
import { isAuthenticated } from "../middlewares/auth.middleware.js"
const router = express.Router();

router.post("/register", registerUser);

router.post("/login", loginUser);

router.get("/logout",isAuthenticated, logoutUser);

router.get("/me",isAuthenticated,getMyProfile)


export default router


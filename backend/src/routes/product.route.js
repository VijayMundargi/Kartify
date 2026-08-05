import express from "express"
import Product from "../models/product.model.js";
import { createProduct, deleteSingleProduct, updateProduct, viewProduct, viewSingleProduct }  from "../controllers/product.controller.js"
import upload from "../middlewares/multer.js";
import { isAuthenticated, authorizeRoles } from "../middlewares/auth.middleware.js"
const router = express.Router();


router.post("/createProduct",isAuthenticated,authorizeRoles("admin"),upload.single("image"),createProduct)
router.get("/product",viewProduct)
router.get("/product/:id",viewSingleProduct)
router.put("/product/:id",isAuthenticated,authorizeRoles("admin"),upload.single("image"),updateProduct)
router.delete("/product/:id",isAuthenticated,authorizeRoles("admin"),deleteSingleProduct)


export default router


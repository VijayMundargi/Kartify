import express from "express";
import {
    createProduct,
    deleteSingleProduct,
    updateProduct,
    viewProduct,
    viewAllProducts,
    viewSingleProduct,
} from "../controllers/product.controller.js";

import upload from "../middlewares/multer.js";
import {
    isAuthenticated,
    authorizeRoles,
} from "../middlewares/auth.middleware.js";

const router = express.Router();

//Customer


router.get("/product", viewAllProducts);

router.get("/product/:id", viewSingleProduct);

// Admin


router.post(
    "/admin/createProduct",
    isAuthenticated,
    authorizeRoles("admin"),
    upload.single("image"),
    createProduct
);


router.get(
    "/admin/product",
    isAuthenticated,
    authorizeRoles("admin"),
    viewProduct
);


router.put(
    "/admin/product/:id",
    isAuthenticated,
    authorizeRoles("admin"),
    upload.single("image"),
    updateProduct
);


router.delete(
    "/admin/product/:id",
    isAuthenticated,
    authorizeRoles("admin"),
    deleteSingleProduct
);

export default router;
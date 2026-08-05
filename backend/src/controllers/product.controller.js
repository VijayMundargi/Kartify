import asyncHandler from "../utils/asyncHandler.js";
import Product from "../models/product.model.js";
import ApiError from "../utils/ApiError.js";
import cloudinary from "../config/cloudinary.config.js";
import logger from "../utils/logger.js";



export const createProduct = asyncHandler(async (req, res) => {
    const {
        name,
        description,
        sku,
        category,
        price,
        stock,
    } = req.body;

    if (!name || !description || !sku || !category || !price || !stock) {
        logger.warn("Required fields are missing");
        throw new ApiError(400, "Please fill all the fields");
    }

    const existingProduct = await Product.findOne({ sku });

    if (existingProduct) {
        logger.warn(`Duplicate SKU : ${sku}`);
        throw new ApiError(409, "Product already exists");
    }

    if (!req.file) {
        logger.warn("Product image missing");
        throw new ApiError(400, "Please upload a product image");
    }

    const result = await cloudinary.uploader.upload(
        `data:${req.file.mimetype};base64,${req.file.buffer.toString("base64")}`,
        {
            folder: "kartify/products",
        }
    );

    const product = await Product.create({
        name,
        description,
        sku,
        category,
        price,
        stock,
        images: [
            {
                public_id: result.public_id,
                url: result.secure_url,
            },
        ],
        createdBy: req.user._id,
    });

    logger.info(`Product created : ${product.name}`);

    res.status(201).json({
        success: true,
        message: "Product created successfully",
        product,
    });
});




export const viewAllProducts = asyncHandler(async (req, res) => {

    const { search } = req.query;

    let query = {};

    if (search) {
        query.name = {
            $regex: search,
            $options: "i",
        };
    }

    const products = await Product.find(query);

    res.status(200).json({
        success: true,
        message: "Products fetched successfully",
        product: products,
    });

});


// ADMIN - OWN PRODUCTS


export const viewProduct = asyncHandler(async (req, res) => {

    

    const products = await Product.find({
        createdBy: req.user._id,
    });

   

    res.status(200).json({
        success: true,
        product: products,
    });
});



export const viewSingleProduct = asyncHandler(async (req, res) => {

    const product = await Product.findById(req.params.id);

    if (!product) {
        throw new ApiError(404, "Product not found");
    }

    res.status(200).json({
        success: true,
        message: "Product fetched successfully",
        product,
    });

});




export const updateProduct = asyncHandler(async (req, res) => {

    const { id } = req.params;

    const {
        name,
        description,
        sku,
        category,
        price,
        discountPrice,
        stock,
    } = req.body;

    const product = await Product.findOne({
        _id: id,
        createdBy: req.user._id,
    });

    if (!product) {
        throw new ApiError(404, "Product not found");
    }

    if (sku && sku !== product.sku) {

        const existingProduct = await Product.findOne({ sku });

        if (existingProduct) {
            throw new ApiError(409, "SKU already exists");
        }

        product.sku = sku;
    }

    if (name) product.name = name;
    if (description) product.description = description;
    if (category) product.category = category;
    if (price) product.price = price;
    if (discountPrice) product.discountPrice = discountPrice;
    if (stock) product.stock = stock;

    if (req.file) {

        if (product.images.length > 0) {
            await cloudinary.uploader.destroy(
                product.images[0].public_id
            );
        }

        const result = await cloudinary.uploader.upload(
            `data:${req.file.mimetype};base64,${req.file.buffer.toString("base64")}`,
            {
                folder: "kartify/products",
            }
        );

        product.images = [
            {
                public_id: result.public_id,
                url: result.secure_url,
            },
        ];
    }

    await product.save();

    logger.info(`Product updated : ${product.name}`);

    res.status(200).json({
        success: true,
        message: "Product updated successfully",
        product,
    });

});




export const deleteSingleProduct = asyncHandler(async (req, res) => {

    const product = await Product.findOne({
        _id: req.params.id,
        createdBy: req.user._id,
    });

    if (!product) {
        logger.warn("Product not found");
        throw new ApiError(404, "Product not found");
    }

    if (product.images.length > 0) {
        await cloudinary.uploader.destroy(
            product.images[0].public_id
        );
    }

    await product.deleteOne();

    logger.info(`Product deleted : ${product.name}`);

    res.status(200).json({
        success: true,
        message: "Product deleted successfully",
    });

});
import asyncHandler from "../utils/asyncHandler.js";
import Product from "../models/product.model.js";
import ApiError from "../utils/ApiError.js";
import cloudinary from "../config/cloudinary.config.js";
import logger from "../utils/logger.js"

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
        throw new ApiError(400, "Please fill all the fields");
        logger.warn("Please fill all the fileds")
    }

    const existingProduct = await Product.findOne({ sku })
    if(existingProduct){
        logger.warn("Product alredy exists")
        throw new ApiError(409, "Product already exists");
      
    }

    
    if (!req.file) {
        logger.warn("Please uplad a image")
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
    });

    logger.info("Product created sucessfully!")

    res.status(201).json({
        success: true,
        message: "Product created successfully",
        product,
    });
});



export const viewProduct = asyncHandler(async (req, res) => {
    const product = await Product.find()
    return res.status(200).json({
        success :true,
        "message":"Product fetced sucessfully!",
        product,
    })
});



export const viewSingleProduct = asyncHandler(async (req, res) => {
    const { id } = req.params
    const product = await Product.findById(id);
    if(!product){
        throw new ApiError(404,"Product not found")
    }
    return res.status(200).json({
        success: true,
        message: "Product fetuced suceffully",
        product
    })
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

    const product = await Product.findById(id);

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

    return res.status(200).json({
        success: true,
        message: "Product updated successfully!",
        product,
    });
    
});

export const deleteSingleProduct = asyncHandler(async (req, res) => {
   
    const product = await Product.findById(req.params.id)
    if(!product){
        logger.warn("Product not found");
        throw new ApiError(404, "Product not found")   
    }
    if(product.images > 0){
        await cloudinary.uploader.destroy(
            product.images[0].public_id
        )
    }

    await Product.findByIdAndDelete(req.params.id);
    
    logger.info("Product deleted succesfully");
    res.status(201).json({
        success: true,
        message:"Product deleted successfully"
    })
});
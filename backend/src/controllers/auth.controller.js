import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import userModel from "../models/user.model.js";
import bcrypt from "bcrypt"
import generateToken from "../config/genereateToken.js";
import redisClient from "../config/redis.config.js";
import jwt from "jsonwebtoken"

export const registerUser = asyncHandler(async(req,res,next)=> {
    const {name,email,password,role, addresses=[]} = req.body;
    if(!name || !email || !password || !role ){
        throw new ApiError(400,"Please fill all the fields");
    }

    let userExists = await userModel.findOne({email})
    if(userExists){
        throw new ApiError(400,"User alredy exists");
    }

    const hashPassword = await bcrypt.hash(password,10)

    const user = await userModel.create({
        name,
        email,
        password:hashPassword,
        addresses,
        role
    })

    const token = generateToken(user._id);
    user.password = undefined
    res.status(200).json({
        success : true,
        message: "user registred succesffuly!!",
        user,
        token,
        
    })

})

export const loginUser = asyncHandler(async(req,res)=>{

    const {email,password} = req.body;

    if(!email || !password){
        throw new ApiError(400,"Please fill all the fields");
    }

   const user = await userModel.findOne({email}).select("+password")
   if(!user){
    throw new ApiError(400,"Invalid email or password")
   }

   const isMatch = await bcrypt.compare(password, user.password)
   if(!isMatch){
        throw new ApiError(400,"Invalid email or password");
   }

   user.password = undefined

   const token = generateToken(user._id);

   res.status(201).json({
    success : true,
    message: "Login sucesffuly!",
    token,
    user,
   })

})


export const logoutUser = asyncHandler(async (req, res) => {
    // 1. Get token from req.token or Authorization header
    const token = req.token || req.headers.authorization?.split(" ")[1];

    if (!token) {
        throw new ApiError(400, "Token is required for logout");
    }

    // 2. Decode safely
    const decoded = jwt.decode(token);

    if (decoded && decoded.exp) {
        const expiresIn = decoded.exp - Math.floor(Date.now() / 1000);

        // Blacklist in Redis until token natural expiration
        if (expiresIn > 0) {
            await redisClient.set(`blacklist_${token}`, "true", {
                EX: expiresIn,
            });
        }
    }

    return res.status(200).json({
        success: true,
        message: "Logged out successfully",
    });
});


export const getMyProfile = asyncHandler(async(req,res)=>{
    return res.status(200).json({
        success : true,
        message:"Profile featched sucessfully",
        user:req.user,
        
    })
})


export const deleteAddress = asyncHandler(async (req, res, next) => {
  const { addressId } = req.params;

  const user = await userModel.findById(req.user.id);

  if (!user) {
    return next(new ApiError(404, "User not found"));
  }

  const address = user.addresses.id(addressId);

  if (!address) {
    return next(new ApiError(404, "Address not found"));
  }

  address.deleteOne();

  await user.save();

  res.status(200).json({
    success: true,
    message: "Address deleted successfully",
  });
});

export const updateAddress = asyncHandler(async (req, res, next) => {
  const { addressId } = req.params;

  const user = await userModel.findById(req.user.id);

  if (!user) {
    return next(new ApiError(404, "User not found"));
  }

  const address = user.addresses.id(addressId);

  if (!address) {
    return next(new ApiError(404, "Address not found"));
  }

  address.fullName = req.body.fullName;
  address.phone = req.body.phone;
  address.addressLine1 = req.body.addressLine1;
  address.addressLine2 = req.body.addressLine2 || "";
  address.city = req.body.city;
  address.state = req.body.state;
  address.postalCode = req.body.postalCode;
  address.country = req.body.country || "India";
  address.isDefault = req.body.isDefault ?? false;

  await user.save();

  res.status(200).json({
    success: true,
    message: "Address updated successfully",
    addresses: user.addresses,
  });
});;

export const resetPassword = asyncHandler(async(req,res)=>{})
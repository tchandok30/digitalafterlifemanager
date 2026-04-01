import {User} from "../models/user.model.js"
import asyncHandler from "../utils/asyncHandler.js"
import ApiError from "../utils/ApiError.js"
import ApiResponse from "../utils/ApiResponse.js"
import {sendOTPEmail} from "../utils/sendMail.js"
import crypto from "crypto"

// 🍪 COOKIE OPTIONS (IMPORTANT FOR APP)
const cookieOptions = {
    httpOnly: true,
    secure: false, // 👉 true in production (HTTPS)
    sameSite: "lax"
}

// =====================================
// 🟢 REGISTER
// =====================================
const registerUser = asyncHandler(async (req, res) => {
    const { username, email, aadharId, password } = req.body

    if (!username || !email || !aadharId || !password) {
        throw new ApiError(400, "Provide all required credentials")
    }

    const alreadyReg = await User.findOne({ email })
    if (alreadyReg) {
        throw new ApiError(409, "User already exists")
    }

    const user = await User.create({
        username,
        email,
        aadharId,
        password
    })

    const accessToken = user.generateAccessToken()
    const refreshToken = user.generateRefreshToken()

    user.refreshToken = refreshToken
    await user.save({ validateBeforeSave: false })

    // 🍪 set cookies
    res.cookie("accessToken", accessToken, cookieOptions)
    res.cookie("refreshToken", refreshToken, cookieOptions)

    return res.status(201).json(
        new ApiResponse(
            201,
            { accessToken },
            "User registered successfully"
        )
    )
})


// =====================================
// 🔐 LOGIN
// =====================================
const login = asyncHandler(async (req, res) => {
    const { email, password } = req.body

    if (!email || !password) {
        throw new ApiError(400, "Provide all required credentials")
    }

    const user = await User.findOne({ email })
    if (!user) throw new ApiError(404, "User not found")

    const isPasswordValid = await user.isPasswordCorrect(password)

    if (!isPasswordValid) {
        throw new ApiError(403, "Invalid credentials")
    }

    const accessToken = user.generateAccessToken()
    const refreshToken = user.generateRefreshToken()

    user.lastLoginAt = new Date()
    user.isSuspectedDeceased = false
    user.deathConfirmations = []
    user.refreshToken = refreshToken

    await user.save({ validateBeforeSave: false })

    // 🍪 set cookies
    res.cookie("accessToken", accessToken, cookieOptions)
    res.cookie("refreshToken", refreshToken, cookieOptions)

    return res.status(200).json(
        new ApiResponse(
            200,
            { accessToken },
            "Login successful"
        )
    )
})


// =====================================
// 🚪 LOGOUT
// =====================================
const logout = asyncHandler(async (req, res) => {
    const userId = req.user._id

    const user = await User.findById(userId)
    if (!user) throw new ApiError(404, "User not found")

    user.refreshToken = null
    await user.save({ validateBeforeSave: false })

    // 🍪 clear cookies
    res.clearCookie("accessToken", cookieOptions)
    res.clearCookie("refreshToken", cookieOptions)

    return res.status(200).json(
        new ApiResponse(200, {}, "Logged out")
    )
})


// =====================================
// 📩 SEND OTP
// =====================================
const sendOtp = asyncHandler(async (req, res) => {
    const email = req.body?.email || req.user?.email

    if (!email) throw new ApiError(400, "Email required")

    const user = await User.findOne({ email })
    if (!user) throw new ApiError(404, "User not found")

    const otp = Math.floor(100000 + Math.random() * 900000).toString()

    const hashedOtp = crypto
        .createHash("sha256")
        .update(otp)
        .digest("hex")

    user.otp = {
        code: hashedOtp,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000) // ✅ FIXED
    }

    await user.save({ validateBeforeSave: false })

    await sendOTPEmail({
        to: email,
        name: user.username,
        otp
    })

    return res.status(200).json(
        new ApiResponse(200, null, "OTP sent successfully")
    )
})


// =====================================
// ✅ VERIFY EMAIL
// =====================================
const verifyEmail = asyncHandler(async (req, res) => {
    const { email, otp } = req.body

    if (!email || !otp) {
        throw new ApiError(400, "Email and OTP required")
    }

    const user = await User.findOne({ email })
    if (!user) throw new ApiError(404, "User not found")

    const hashedOtp = crypto
        .createHash("sha256")
        .update(otp)
        .digest("hex")

    if (!user.otp?.code) {
        throw new ApiError(400, "No OTP found")
    }

    if (user.otp.expiresAt < Date.now()) {
        throw new ApiError(400, "OTP expired")
    }

    if (user.otp.code !== hashedOtp) {
        throw new ApiError(400, "Invalid OTP")
    }

    user.isVerified = true
    user.otp = null

    await user.save({ validateBeforeSave: false })

    return res.status(200).json(
        new ApiResponse(200, null, "Email verified successfully")
    )
})


// =====================================
export {
    registerUser,
    login,
    logout,
    sendOtp,
    verifyEmail
}
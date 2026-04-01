import mongoose from "mongoose"
import crypto from "crypto"
import jwt from "jsonwebtoken"
import bcrypt from "bcrypt"

const userSchema = new mongoose.Schema({

    // =====================================
    // 👤 BASIC INFO
    // =====================================
    username: {
        type: String,
        required: true,
        trim: true
    },

    email: {
        type: String,
        required: true,
        trim: true,
        unique: true,
        lowercase: true
    },

    // 🔐 Aadhaar (hashed)
    aadharId: {
        type: String,
        required: true,
        trim: true
    },

    password: {
        type: String,
        required: true
    },

    // =====================================
    // ⚰️ DEATH STATUS SYSTEM
    // =====================================
    isDeceased: {
        type: Boolean,
        default: false
    },

    isSuspectedDeceased: {
        type: Boolean,
        default: false
    },

    lastLoginAt: {
        type: Date,
        default: Date.now
    },

    // =====================================
    // 🧑‍🤝‍🧑 GUARDIANS
    // =====================================
    guardians: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User"
        }
    ],

    // 🧠 Death confirmations (guardian voting)
    deathConfirmations: [
        {
            guardian: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User"
            },
            confirmed: {
                type: Boolean,
                default: true
            }
        }
    ],

    // =====================================
    // 🔐 OTP SYSTEM
    // =====================================
    otp: {
        code: String,
        expiresAt: Date
    },

    isVerified: {
        type: Boolean,
        default: false
    },

    // =====================================
    // 🔁 AUTH TOKENS
    // =====================================
    refreshToken: {
        type: String
    }

}, { timestamps: true })


// =====================================
// 🔐 HASH PASSWORD
// =====================================
userSchema.pre("save", async function (next) {
    if (!this.isModified("password")) return //next()

    this.password = await bcrypt.hash(this.password, 10)
    // next()
})


// =====================================
// 🔐 HASH AADHAAR (IMPORTANT)
// =====================================
userSchema.pre("save", async function (next) {
    // if (!this.isModified("aadharId")) return next()

    this.aadharId = await bcrypt.hash(this.aadharId, 10)
    // next()
})


// =====================================
// 🔑 PASSWORD CHECK
// =====================================
userSchema.methods.isPasswordCorrect = async function (password) {
    return await bcrypt.compare(password, this.password)
}


// =====================================
// 🎟️ ACCESS TOKEN
// =====================================
userSchema.methods.generateAccessToken = function () {
    return jwt.sign(
        {
            _id: this._id,
            email: this.email
        },
        process.env.ACCESS_TOKEN_SECRET,
        { expiresIn: process.env.ACCESS_TOKEN_EXPIRY }
    )
}


// =====================================
// 🔁 REFRESH TOKEN
// =====================================
userSchema.methods.generateRefreshToken = function () {
    return jwt.sign(
        {
            _id: this._id
        },
        process.env.REFRESH_TOKEN_SECRET,
        { expiresIn: process.env.REFRESH_TOKEN_EXPIRY }
    )
}


// =====================================
// 🔐 RANDOM TOKEN (FOR RESET / LINKS)
// =====================================
userSchema.methods.generateRandomToken = function () {
    const unHashedToken = crypto.randomBytes(32).toString("hex")

    const hashedToken = crypto
        .createHash("sha256")
        .update(unHashedToken)
        .digest("hex")

    const expiry = Date.now() + 20 * 60 * 1000

    return {
        unHashedToken,
        hashedToken,
        expiry
    }
}


// =====================================
export const User = mongoose.model("User", userSchema)
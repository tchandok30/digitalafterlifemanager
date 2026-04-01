import { Router } from "express"
import {
    registerUser,
    login,
    logout,
    sendOtp,
    verifyEmail
} from "../controllers/auth.controller.js"
import { verifyJWT } from "../middlewares/auth.middleware.js"

const router = Router()

router.post("/register", registerUser)
router.post("/login", login)
router.post("/logout", verifyJWT, logout)

router.post("/send-otp", sendOtp)
router.post("/verify-otp", verifyEmail)

export default router
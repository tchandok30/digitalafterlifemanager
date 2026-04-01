import { Router } from "express"
import { verifyJWT } from "../middlewares/auth.middleware.js"
import { unlockAsset } from "../controllers/unlock.controller.js"

const router = Router()

router.use(verifyJWT)

// 🔓 Final unlock
router.post("/:assetId", unlockAsset)

export default router
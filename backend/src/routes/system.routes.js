import { Router } from "express"
import { verifyJWT } from "../middlewares/auth.middleware.js"
import {
    triggerDeath,
    getDeathStatus
} from "../controllers/system.controller.js"

const router = Router()

// router.use(verifyJWT)

router.post("/trigger-death/:userId", triggerDeath)
router.get("/status/:userId", getDeathStatus)

export default router
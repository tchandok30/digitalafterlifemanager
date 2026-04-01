import { Router } from "express"
import { verifyJWT } from "../middlewares/auth.middleware.js"
import {
    createVault,
    approveVault,
    getVault,
    getUserVaults
} from "../controllers/vault.controller.js"

const router = Router()

router.use(verifyJWT)

router.post("/create", createVault)

router.get("/", getUserVaults)
router.get("/:vaultId", getVault)

router.post("/:vaultId/approve", approveVault)

export default router
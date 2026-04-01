import { Router } from "express"
import { verifyJWT } from "../middlewares/auth.middleware.js"
import { upload } from "../middlewares/multer.middleware.js"

import {
    uploadAsset,
    getVaultAssets,
    downloadAsset
} from "../controllers/asset.controller.js"

const router = Router()

router.use(verifyJWT)

// 📤 Upload
router.post("/upload/:vaultId", upload.single("file"), uploadAsset)

// 📂 Get all assets of a vault
router.get("/vault/:vaultId", getVaultAssets)

// 📥 Download asset
router.get("/:assetId", downloadAsset)

export default router
import axios from "axios"

import { Asset } from "../models/asset.model.js"
import { Vault } from "../models/vault.model.js"
import { Shard } from "../models/shard.model.js"
import { User } from "../models/user.model.js"

import { decryptData } from "../utils/encryption.js"
import { combineKey } from "../utils/sss.js"


export const unlockAsset = async (req, res) => {
    try {
        const { assetId } = req.params
        const userId = req.user._id

        // ============================
        // 1️⃣ GET ASSET
        // ============================
        const asset = await Asset.findById(assetId)
        if (!asset) {
            return res.status(404).json({ message: "Asset not found" })
        }

        // ============================
        // 2️⃣ GET VAULT + OWNER
        // ============================
        const vault = await Vault.findById(asset.vault)
        const owner = await User.findById(vault.owner)

        // ============================
        // 3️⃣ CHECK DEATH TRIGGER
        // ============================
        if (!owner.isDeceased) {
            return res.status(403).json({
                message: "Vault is still locked"
            })
        }

        // ============================
        // 4️⃣ CHECK GUARDIAN
        // ============================
        const guardian = vault.guardians.find(
            g => g.user.toString() === userId.toString()
        )

        if (!guardian) {
            return res.status(403).json({
                message: "Not authorized (not a guardian)"
            })
        }

        if (!vault.isUnlocked) {
            return res.status(403).json({
                message: "Vault not unlocked yet (threshold not met)"
            })
        }

        // ============================
        // 5️⃣ FETCH SHARDS
        // ============================
        const shards = await Shard.find({
            vaultId: vault._id
        }).limit(vault.threshold)

        if (shards.length < vault.threshold) {
            return res.status(400).json({
                message: "Not enough shards"
            })
        }

        // ============================
        // 6️⃣ DECRYPT SHARDS
        // ============================
        const shardKey = Buffer.from(
            process.env.SHARD_ENCRYPTION_KEY,
            "hex"
        )

        const shares = shards.map(shard => {
            const decrypted = decryptData(
                shard.data.encryptedData,
                shardKey,
                shard.data.iv,
                shard.data.authTag
            )

            return decrypted.toString() // base64
        })

        // ============================
        // 7️⃣ RECONSTRUCT MASTER KEY
        // ============================
        const masterKey = await combineKey(shares)

        // ============================
        // 8️⃣ FETCH FILE FROM CLOUDINARY
        // ============================
        const response = await axios.get(asset.storage.url, {
            responseType: "arraybuffer"
        })

        const encryptedBuffer = Buffer.from(response.data)

        // ============================
        // 9️⃣ DECRYPT FILE
        // ============================
        const decryptedBuffer = decryptData(
            encryptedBuffer,
            masterKey,
            asset.encryption.iv,
            asset.encryption.authTag
        )

        // ============================
        // 🔟 SEND FILE
        // ============================
        res.setHeader(
            "Content-Disposition",
            `attachment; filename="${asset.name}"`
        )

        res.send(decryptedBuffer)

        // 🧹 Cleanup
        masterKey.fill(0)

    } catch (error) {
        console.error(error)
        res.status(500).json({ message: error.message })
    }
}
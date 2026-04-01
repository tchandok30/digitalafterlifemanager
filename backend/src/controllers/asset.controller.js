import cloudinary from "../config/cloudinary.js"
import axios from "axios"

import { Vault } from "../models/vault.model.js"
import { Asset } from "../models/asset.model.js"

import { decryptData, encryptData } from "../utils/encryption.js"
import { reconstructKeyFromShards } from "../utils/reconstructKey.js"


// =====================================
// 📤 UPLOAD ASSET (ENCRYPT → CLOUDINARY)
// =====================================
export const uploadAsset = async (req, res) => {
    try {
        const { vaultId } = req.params
        const file = req.file
        const userId = req.user._id

        if (!file) {
            return res.status(400).json({ message: "File required" })
        }

        const vault = await Vault.findById(vaultId)
        if (!vault) {
            return res.status(404).json({ message: "Vault not found" })
        }

        if (vault.isUnlocked) {
            return res.status(400).json({
                message: "Vault already unlocked"
            })
        }

        if (vault.owner.toString() !== userId.toString()) {
            return res.status(403).json({
                message: "Only owner can upload assets"
            })
        }

        // 🔑 reconstruct key
        const masterKey = await reconstructKeyFromShards(vaultId)

        // 🔐 encrypt file
        const { encryptedData, iv, authTag } = encryptData(
            file.buffer,
            masterKey
        )

        // ☁️ upload encrypted buffer to Cloudinary
        const uploadResult = await new Promise((resolve, reject) => {
            const stream = cloudinary.uploader.upload_stream(
                {
                    folder: "digital-afterlife",
                    resource_type: "auto"
                },
                (error, result) => {
                    if (error) return reject(error)
                    resolve(result)
                }
            )
            stream.end(encryptedData)
        })

        // 📄 determine type
        const fileType = file.mimetype.startsWith("image")
            ? "IMAGE"
            : file.mimetype.startsWith("video")
                ? "VIDEO"
                : "DOCUMENT"

        // 💾 save asset
        const asset = await Asset.create({
            vault: vaultId,
            owner: userId,
            name: file.originalname,
            type: fileType,

            storage: {
                url: uploadResult.secure_url,
                public_id: uploadResult.public_id
            },

            encryption: {
                iv,
                authTag
            },

            action: "TRANSFER",
            sizeInBytes: file.size
        })

        // 🔗 attach to vault
        await Vault.findByIdAndUpdate(vaultId, {
            $push: { assets: asset._id }
        })

        // 🔥 wipe key
        masterKey.fill(0)

        return res.status(201).json({
            message: "Asset uploaded securely",
            asset
        })

    } catch (error) {
        return res.status(500).json({ message: error.message })
    }
}


// =====================================
// 📂 GET VAULT ASSETS (METADATA)
// =====================================
export const getVaultAssets = async (req, res) => {
    try {
        const { vaultId } = req.params
        const userId = req.user._id

        const vault = await Vault.findById(vaultId)
        if (!vault) {
            return res.status(404).json({ message: "Vault not found" })
        }

        const isOwner = vault.owner.toString() === userId.toString()
        const isGuardian = vault.guardians.some(
            g => g.user.toString() === userId.toString()
        )

        if (!isOwner && !isGuardian) {
            return res.status(403).json({ message: "Access denied" })
        }

        const assets = await Asset.find({ vault: vaultId })

        return res.status(200).json({ assets })

    } catch (error) {
        return res.status(500).json({ message: error.message })
    }
}


// =====================================
// 📥 DOWNLOAD + DECRYPT ASSET
// =====================================
export const downloadAsset = async (req, res) => {
    try {
        const { assetId } = req.params
        const userId = req.user._id

        const asset = await Asset.findById(assetId)
        if (!asset) {
            return res.status(404).json({ message: "Asset not found" })
        }

        const vault = await Vault.findById(asset.vault)

        if (!vault.isUnlocked) {
            return res.status(403).json({
                message: "Vault is locked"
            })
        }

        const isOwner = vault.owner.toString() === userId.toString()
        const isGuardian = vault.guardians.some(
            g => g.user.toString() === userId.toString()
        )

        if (!isOwner && !isGuardian) {
            return res.status(403).json({ message: "Access denied" })
        }

        // 🔑 reconstruct key
        const masterKey = await reconstructKeyFromShards(vault._id)

        // ☁️ fetch encrypted file from Cloudinary
        const response = await axios.get(asset.storage.url, {
            responseType: "arraybuffer"
        })

        const encryptedBuffer = Buffer.from(response.data)

        // 🔓 decrypt
        const decrypted = decryptData(
            encryptedBuffer,
            masterKey,
            asset.encryption.iv,
            asset.encryption.authTag
        )

        // 🔥 wipe key
        masterKey.fill(0)

        res.setHeader(
            "Content-Disposition",
            `attachment; filename="${asset.name}"`
        )

        res.send(decrypted)

    } catch (error) {
        return res.status(500).json({ message: error.message })
    }
}
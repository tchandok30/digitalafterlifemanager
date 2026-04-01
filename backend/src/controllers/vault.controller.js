import crypto from "crypto"
import { Vault } from "../models/vault.model.js"
import { Shard } from "../models/shard.model.js"
import { User } from "../models/user.model.js"
import { splitKey } from "../utils/sss.js"
import { encryptData } from "../utils/encryption.js"

// =====================================
// 🟢 CREATE VAULT
// =====================================
export const createVault = async (req, res) => {
    try {
        const userId = req.user._id
        const { name, guardians } = req.body

        // 🧾 Validation
        if (!name) {
            return res.status(400).json({ message: "Vault name required" })
        }

        if (!guardians || guardians.length < 2) {
            return res.status(400).json({
                message: "Minimum 2 guardians required"
            })
        }

        // ❌ Owner cannot be guardian
        if (guardians.includes(userId.toString())) {
            return res.status(400).json({
                message: "Owner cannot be a guardian"
            })
        }

        // ❌ Duplicate guardians check
        const unique = new Set(guardians.map(g => g.toString()))
        if (unique.size !== guardians.length) {
            return res.status(400).json({
                message: "Duplicate guardians not allowed"
            })
        }

        // 🔑 Generate Master Key
        const masterKey = new Uint8Array(crypto.randomBytes(32))

        const totalShares = guardians.length + 1
        const threshold = Math.ceil(totalShares / 2)

        // 🧩 Split Key (SSS)
        const shares = await splitKey(masterKey, totalShares, threshold)

        // 🗂️ Create Vault
        const vault = await Vault.create({
            owner: userId,
            title: name,
            guardians: guardians.map(g => ({
                user: g,
                approved: false
            })),
            threshold,
            status: "ACTIVE" // ✅ consistent with schema
        })

        // 🔐 Encrypt shards
        const shardKey = Buffer.from(process.env.SHARD_ENCRYPTION_KEY, "hex")

        const shardDocs = shares.map((share, index) => {
            const encrypted = encryptData(
                Buffer.from(share.data),
                shardKey
            )

            return {
                vaultId: vault._id,
                shardIndex: share.index,
                shardValue: encrypted, // ✅ FIXED
                assignedTo: index === 0 ? userId : guardians[index - 1],
                location: index == 0? "SERVER" : "GUARDIAN",
                isUsed: false
            }
        })

        await Shard.insertMany(shardDocs)

        return res.status(201).json({
            message: "Vault created successfully",
            vault
        })

    } catch (error) {
        return res.status(500).json({ message: error.message })
    }
}


// =====================================
// 🟡 APPROVE VAULT (Guardian)
// =====================================
export const approveVault = async (req, res) => {
    try {
        const { vaultId } = req.params
        const userId = req.user._id

        const vault = await Vault.findById(vaultId)

        if (!vault) {
            return res.status(404).json({ message: "Vault not found" })
        }

        const owner = await User.findById(vault.owner)

        // 🔒 Death check
        if (!owner.isDeceased) {
            return res.status(403).json({
                message: "Vault access not activated yet"
            })
        }

        // 🔍 Guardian check
        const guardian = vault.guardians.find(
            g => g.user.toString() === userId.toString()
        )

        if (!guardian) {
            return res.status(403).json({
                message: "You are not a guardian"
            })
        }

        // ❌ Double approval check
        if (guardian.approved) {
            return res.status(400).json({
                message: "Already approved"
            })
        }

        // ✅ Approve
        guardian.approved = true
        await vault.save()

        // 🔢 Count approvals
        const approvedCount = vault.guardians.filter(g => g.approved).length

        // 🔓 Unlock vault
        if (approvedCount >= vault.threshold) {
            vault.status = "EXECUTED" // ✅ FINAL STATE
            await vault.save()
        }

        return res.status(200).json({
            message: "Approval recorded",
            approvedCount,
            threshold: vault.threshold,
            status: vault.status
        })

    } catch (error) {
        return res.status(500).json({ message: error.message })
    }
}


// =====================================
// 🔍 GET SINGLE VAULT
// =====================================
export const getVault = async (req, res) => {
    try {
        const { vaultId } = req.params
        const userId = req.user._id

        const vault = await Vault.findById(vaultId)
            .populate("guardians.user", "username email")
            .populate("assets")

        if (!vault) {
            return res.status(404).json({ message: "Vault not found" })
        }

        // 🔐 Access control
        const isOwner = vault.owner.toString() === userId.toString()

        const isGuardian = vault.guardians.some(
            g => g.user._id.toString() === userId.toString()
        )

        if (!isOwner && !isGuardian) {
            return res.status(403).json({
                message: "Access denied"
            })
        }

        return res.status(200).json({ vault })

    } catch (error) {
        return res.status(500).json({ message: error.message })
    }
}


// =====================================
// 📂 GET ALL USER VAULTS
// =====================================
export const getUserVaults = async (req, res) => {
    try {
        const userId = req.user._id

        const vaults = await Vault.find({
            $or: [
                { owner: userId },
                { "guardians.user": userId }
            ]
        }).select("title status threshold createdAt")

        return res.status(200).json({ vaults })

    } catch (error) {
        return res.status(500).json({ message: error.message })
    }
}
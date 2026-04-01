import { User } from "../models/user.model.js"
import { Vault } from "../models/vault.model.js"

// =====================================
// ⚰️ TRIGGER DEATH (MANUAL - DEMO)
// =====================================
export const triggerDeath = async (req, res) => {
    try {
        const { userId } = req.params

        const user = await User.findById(userId)
        if (!user) {
            return res.status(404).json({ message: "User not found" })
        }

        user.isDeceased = true
        await user.save()

        return res.status(200).json({
            message: "User marked as deceased"
        })

    } catch (error) {
        return res.status(500).json({ message: error.message })
    }
}


// =====================================
// 🔍 CHECK STATUS
// =====================================
export const getDeathStatus = async (req, res) => {
    try {
        const { userId } = req.params

        const user = await User.findById(userId).select("isDeceased")

        return res.status(200).json({
            isDeceased: user.isDeceased
        })

    } catch (error) {
        return res.status(500).json({ message: error.message })
    }
}
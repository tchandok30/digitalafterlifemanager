import { User } from "../models/user.model.js"

export const confirmDeath = async (req, res) => {
    try {
        const { userId } = req.params
        const guardianId = req.user._id

        const user = await User.findById(userId)

        if (!user) {
            return res.status(404).json({ message: "User not found" })
        }

        if (!user.isSuspectedDeceased) {
            return res.status(400).json({
                message: "User not marked as suspected"
            })
        }

        // 🔒 check guardian
        if (!user.guardians.includes(guardianId)) {
            return res.status(403).json({
                message: "Not a guardian"
            })
        }

        // ❌ prevent double vote
        const already = user.deathConfirmations.find(
            g => g.guardian.toString() === guardianId.toString()
        )

        if (already) {
            return res.status(400).json({
                message: "Already confirmed"
            })
        }

        // ✅ add confirmation
        user.deathConfirmations.push({
            guardian: guardianId,
            confirmed: true
        })

        // 🔢 threshold (simple: majority)
        const threshold = Math.ceil(user.guardians.length / 2)

        if (user.deathConfirmations.length >= threshold) {
            user.isDeceased = true
            console.log(`⚰️ User confirmed deceased: ${user.email}`)
        }

        await user.save()

        return res.json({
            message: "Confirmation recorded",
            confirmations: user.deathConfirmations.length,
            threshold
        })

    } catch (error) {
        return res.status(500).json({ message: error.message })
    }
}
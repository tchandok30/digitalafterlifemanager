import cron from "node-cron"
import { User } from "../models/user.model.js"

const DAYS_LIMIT = 90

export const startDeathCheckCron = () => {
    cron.schedule("0 0 * * *", async () => {
        console.log("🕒 Running death check job...")

        try {
            const cutoff = new Date(
                Date.now() - DAYS_LIMIT * 24 * 60 * 60 * 1000
            )

            const users = await User.find({
                lastLoginAt: { $lt: cutoff },
                isDeceased: false
            })

            for (const user of users) {
                user.isSuspectedDeceased = true
                await user.save()

                console.log(`⚠️ Suspected deceased: ${user.email}`)

                // 🔔 later: send email / notify guardians
            }

        } catch (error) {
            console.error("❌ Cron error:", error.message)
        }

    })
}
import dotenv from "dotenv"
dotenv.config()

import app from "../src/app.js"
import connectDB from "./db/index.js"
import { startDeathCheckCron } from "../src/cron/deathCheck.cron.js"

const PORT = process.env.PORT || 8000

const startServer = async () => {
  try {
    await connectDB()

    // ✅ START CRON JOB
    startDeathCheckCron()

    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`)
    })

  } catch (error) {
    console.error("❌ Failed to start server:", error.message)
    process.exit(1)
  }
}

startServer()
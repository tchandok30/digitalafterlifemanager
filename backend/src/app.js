import express from "express"
import cookieParser from "cookie-parser"

import authRoutes from "./routes/auth.routes.js"
import userRoutes from "./routes/user.routes.js"
import vaultRoutes from "./routes/vault.routes.js"
import assetRoutes from "./routes/asset.routes.js"
import unlockRoutes from "./routes/unlock.routes.js"
import systemRoutes from "./routes/system.routes.js"

const app = express()

app.use(express.json())
app.use(cookieParser())

// ✅ Routes
app.use("/api/v1/auth", authRoutes)
app.use("/api/v1/users", userRoutes)
app.use("/api/v1/vaults", vaultRoutes)
app.use("/api/v1/assets", assetRoutes)
app.use("/api/v1/unlock", unlockRoutes)
app.use("/api/v1/system", systemRoutes)

export default app
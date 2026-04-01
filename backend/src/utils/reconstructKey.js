import { Shard } from "../models/shard.model.js"
import { Vault } from "../models/vault.model.js"
import { decryptData } from "./encryption.js"
import { combineKey } from "./sss.js"

export const reconstructKeyFromShards = async (vaultId) => {
    // 🔍 1. Get vault
    const vault = await Vault.findById(vaultId)

    if (!vault) throw new Error("Vault not found")

    // 🔒 2. Ensure vault is unlocked
    if (!vault.isUnlocked) {
        throw new Error("Vault is locked")
    }

    // 🧩 3. Get required shards only
    const shards = await Shard.find({
        vaultId,
        isUsed: false
    }).limit(vault.threshold)

    if (shards.length < vault.threshold) {
        throw new Error("Not enough shards to reconstruct key")
    }

    const shardKey = Buffer.from(process.env.SHARD_ENCRYPTION_KEY, "hex")

    // 🔓 4. Decrypt shards
    const decryptedShares = shards.map(shard => {
        const decrypted = decryptData(
            shard.data.encryptedData,
            shardKey,
            shard.data.iv,
            shard.data.authTag
        )

        return decrypted.toString() // base64 string
    })

    // 🔗 5. Combine shares
    const masterKey = await combineKey(decryptedShares)

    // 🔥 6. Mark shards as used
    await Shard.updateMany(
        { _id: { $in: shards.map(s => s._id) } },
        { $set: { isUsed: true } }
    )

    return masterKey
}
import { split, combine } from "shamir-secret-sharing"

// 🔐 Split key into shards
export const splitKey = async (keyBuffer, totalShares, threshold) => {
    if (!keyBuffer) throw new Error("Key is required")
    if (threshold > totalShares) {
        throw new Error("Threshold cannot be greater than total shares")
    }

    const shares = await split(keyBuffer, totalShares, threshold)

    return shares.map((share, index) => ({
        index: index + 1,
        data: Buffer.from(share).toString("base64")
    }))
}

// 🔓 Combine shards
export const combineKey = async (shares) => {
    if (!shares || shares.length === 0) {
        throw new Error("Shares are required")
    }

    const decoded = shares.map(s =>
        Uint8Array.from(Buffer.from(s, "base64"))
    )

    const recovered = await combine(decoded)

    return Buffer.from(recovered) // 🔑 BUFFER
}
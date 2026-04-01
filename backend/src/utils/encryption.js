import crypto from "crypto"

const ALGORITHM = "aes-256-gcm"
const IV_LENGTH = 16

// 🔐 Encrypt (BUFFER SAFE)
export const encryptData = (data, key) => {
    if (!data) throw new Error("Data is required")
    if (!key) throw new Error("Key is required")

    const keyBuffer = Buffer.isBuffer(key)
        ? key
        : Buffer.from(key, "hex")

    if (keyBuffer.length !== 32) {
        throw new Error("Key must be 32 bytes")
    }

    const dataBuffer = Buffer.isBuffer(data)
        ? data
        : Buffer.from(data)

    const iv = crypto.randomBytes(IV_LENGTH)

    const cipher = crypto.createCipheriv(ALGORITHM, keyBuffer, iv)

    const encrypted = Buffer.concat([
        cipher.update(dataBuffer),
        cipher.final()
    ])

    const authTag = cipher.getAuthTag()

    return {
        encryptedData: encrypted,
        iv: iv.toString("hex"),
        authTag: authTag.toString("hex")
    }
}

// 🔓 Decrypt → BUFFER
export const decryptData = (encryptedData, key, iv, authTag) => {
    const keyBuffer = Buffer.isBuffer(key)
        ? key
        : Buffer.from(key, "hex")

    const decipher = crypto.createDecipheriv(
        ALGORITHM,
        keyBuffer,
        Buffer.from(iv, "hex")
    )

    decipher.setAuthTag(Buffer.from(authTag, "hex"))

    return Buffer.concat([
        decipher.update(encryptedData),
        decipher.final()
    ])
}
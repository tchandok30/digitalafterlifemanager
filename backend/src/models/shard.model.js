import mongoose from "mongoose";

const shardSchema = new mongoose.Schema({

    vaultId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Vault",
        required: true
    },

    shardIndex: {
        type: Number,
        required: true
    },

    // 🔐 Encrypted shard (FULL OBJECT)
    data: {
        encryptedData: Buffer,
        iv: String,
        authTag: String
    },

    // 👤 Who holds this shard
    guardian: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null // null = server shard
    },

    location: {
        type: String,
        enum: ["SERVER", "GUARDIAN"],
        required: true
    },

    isUsed: {
        type: Boolean,
        default: false
    }

}, { timestamps: true });

export const Shard = mongoose.model("Shard", shardSchema);
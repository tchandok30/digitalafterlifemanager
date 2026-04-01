import mongoose from "mongoose";

const assetSchema = new mongoose.Schema({

    // 🔗 Vault reference
    vault: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Vault",
        required: true
    },

    // 👤 Owner
    owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    // 📄 File info
    name: {
        type: String,
        required: true
    },

    type: {
        type: String,
        enum: ["DOCUMENT", "IMAGE", "VIDEO", "CREDENTIAL", "OTHER"],
        default: "OTHER"
    },

    // ☁️ S3 Storage
    storage: {
        url: {
            type: String,
            required: true
        },
        key: {
            type: String,
            required: true
        },
        bucket: {
            type: String
        }
    },

    // 🔐 Encryption (IMPORTANT)
    encryption: {
        algorithm: {
            type: String,
            default: "AES-256-GCM"
        },
        iv: {
            type: String,
            required: true
        },
        authTag: {
            type: String,
            required: true
        }
    },

    // ⚙️ What to do after unlock
    action: {
        type: String,
        enum: ["TRANSFER", "DELETE"],
        required: true
    },

    // 👨‍👩‍👧 Beneficiaries
    beneficiaries: [
        {
            name: String,
            email: String,
            relation: String
        }
    ],

    // 📊 Optional metadata
    sizeInBytes: Number,
    estimatedCO2: Number,

    // 📌 Status
    status: {
        type: String,
        enum: ["ACTIVE", "PROCESSED"],
        default: "ACTIVE"
    }

}, { timestamps: true });

export const Asset = mongoose.model("Asset", assetSchema);
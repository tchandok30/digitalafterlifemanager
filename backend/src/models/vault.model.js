import mongoose from "mongoose";

const vaultSchema = new mongoose.Schema({

    owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    title: {
        type: String,
        default: "My Vault"
    },

    status: {
        type: String,
        enum: ["ACTIVE", "TRIGGERED", "EXECUTED"],
        default: "ACTIVE"
    },

    // 👥 Guardians snapshot
    guardians: [
        {
            user: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User"
            },
            approved: {
                type: Boolean,
                default: false
            }
        }
    ],

    // 🔐 REQUIRED FOR SSS
    threshold: {
        type: Number,
        required: true
    },

    isUnlocked: {
        type: Boolean,
        default: false
    },

    // 🔐 Encryption metadata
    encryption: {
        algorithm: {
            type: String,
            default: "AES-256-GCM"
        }
    },

    assets: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Asset"
        }
    ],

    rules: [
        {
            asset: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Asset"
            },
            action: {
                type: String,
                enum: ["TRANSFER", "DELETE"]
            }
        }
    ],

    beneficiaries: [
        {
            user: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User",
                default: null
            },
            name: String,
            email: String,
            relation: String
        }
    ],

    carbonStats: {
        estimatedCO2Saved: {
            type: Number,
            default: 0
        }
    }

}, { timestamps: true });

export const Vault = mongoose.model("Vault", vaultSchema);
import mongoose, { Schema } from "mongoose";

export interface IRevokedToken {
    tokenHash: string;
    expiresAt: Date;
}

const revokedTokenSchema = new Schema<IRevokedToken>({
    tokenHash: {
        type: String,
        required: true,
        unique: true,
    },
    expiresAt: {
        type: Date,
        required: true,
    },
});

// MongoDB removes the record after the revoked token has expired.
revokedTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const RevokedToken = mongoose.model<IRevokedToken>("RevokedToken", revokedTokenSchema);
export default RevokedToken;

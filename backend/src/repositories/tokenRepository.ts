import RevokedToken from "../models/revokedTokenModel";

export const addRevokedToken = async ({
    tokenHash,
    expiresAt,
}: {
    tokenHash: string;
    expiresAt: Date;
}): Promise<void> => {
    await RevokedToken.updateOne(
        { tokenHash },
        { $setOnInsert: { tokenHash, expiresAt } },
        { upsert: true }
    );
};

export const isTokenRevoked = async (tokenHash: string): Promise<boolean> =>
    (await RevokedToken.exists({ tokenHash })) !== null;

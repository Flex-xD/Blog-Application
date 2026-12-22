/**
 * Fails fast at startup when a required environment variable is missing or empty.
 */
export const requireEnv = (names: string[]): void => {
    const missing = names.filter((name) => !process.env[name]?.trim());

    if (missing.length > 0) {
        throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
    }
};

/**
 * Reads TRUST_PROXY as a count of proxy hops in front of the server.
 * Returns false when it is empty, which keeps Express's default (no proxy).
 */
export const getTrustProxy = (value = process.env.TRUST_PROXY): number | false => {
    const trimmed = value?.trim();
    if (!trimmed) return false;

    const hops = Number(trimmed);
    if (!Number.isInteger(hops) || hops < 1) {
        throw new Error("TRUST_PROXY must be a positive integer (number of proxy hops)");
    }

    return hops;
};

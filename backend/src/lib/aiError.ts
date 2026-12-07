import axios from "axios";

/**
 * One readable sentence for a failed AI-provider request.
 *
 * A provider failure is a real, expected condition (bad key, rate limit,
 * timeout, outage), not a bug in this server, so the client must be told what
 * happened instead of the generic 500 message. The raw provider text is not
 * echoed: it can carry the provider's own diagnostics, and the caller already
 * logs the original error. Callers pick their own status code, so each endpoint
 * keeps the contract it had before.
 */
export const describeAIError = (error: unknown): string => {
    // `axios.isAxiosError` instead of `instanceof`: it reads the flag axios sets
    // on the error, so it keeps working when axios is loaded twice (CJS + ESM).
    if (!axios.isAxiosError(error)) {
        return "The AI service request failed unexpectedly , please try again";
    }

    if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
        return "The AI service took too long to respond , please try again";
    }

    const status = error.response?.status;

    if (!status) {
        return "Could not reach the AI service , please check the connection and try again";
    }

    // 401 / 403: the server's own key was rejected, never the caller's fault.
    if (status === 401 || status === 403) {
        return "The AI service rejected the API credentials , please check the server configuration";
    }

    if (status === 429) {
        return "The AI service is rate limiting requests , please try again in a moment";
    }

    if (status >= 500) {
        return "The AI service is temporarily unavailable , please try again later";
    }

    return `The AI service rejected the request (status ${status})`;
};

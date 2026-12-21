import { AppError } from "./AppError";

export interface PaginationMeta {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasMore: boolean;
    nextPage: number | null;
    prevPage: number | null;
}

interface ParsePaginationOptions {
    /** Value used when the caller sent no usable `limit` (lenient mode only). */
    defaultLimit?: number;
    /**
     * Reject non-numeric or below-one values with a 400 instead of clamping.
     * Endpoints that already answered "Invalid pagination parameters" keep
     * that contract; the mixed feed clamps instead.
     */
    strict?: boolean;
}

export const parsePagination = (
    { page = "1", limit = "10" }: { page?: string; limit?: string },
    { defaultLimit = 10, strict = false }: ParsePaginationOptions = {}
): { page: number; limit: number } => {
    const rawPage = parseInt(page, 10);
    const rawLimit = parseInt(limit, 10);

    if (strict) {
        if (isNaN(rawPage) || isNaN(rawLimit) || rawPage < 1 || rawLimit < 1) {
            throw AppError.badRequest("Invalid pagination parameters");
        }
        return { page: rawPage, limit: rawLimit };
    }

    return {
        page: Math.max(rawPage || 1, 1),
        limit: Math.max(rawLimit || defaultLimit, 1),
    };
};

/**
 * Builds the `pagination` object every list endpoint answers with.
 *
 * `totalPages` can be overridden when a caller paginates a mixed result set
 * differently from `total / limit`.
 */
export const buildPaginationMeta = ({
    page,
    limit,
    total,
    totalPages,
}: {
    page: number;
    limit: number;
    total: number;
    totalPages?: number;
}): PaginationMeta => {
    const pages = totalPages ?? Math.ceil(total / limit);

    return {
        page,
        limit,
        total,
        totalPages: pages,
        hasMore: page < pages,
        nextPage: page < pages ? page + 1 : null,
        prevPage: page > 1 ? page - 1 : null,
    };
};

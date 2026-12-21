import test from "node:test";
import assert from "node:assert/strict";
import { buildPaginationMeta, parsePagination } from "../lib/pagination";

test("parsePagination clamps values in lenient mode", () => {
    assert.deepEqual(parsePagination({ page: "0", limit: "0" }), { page: 1, limit: 10 });
});

test("parsePagination rejects bad values in strict mode", () => {
    assert.throws(
        () => parsePagination({ page: "0", limit: "10" }, { strict: true }),
        /Invalid pagination parameters/
    );
});

test("buildPaginationMeta returns page links from total and limit", () => {
    assert.deepEqual(
        buildPaginationMeta({ page: 2, limit: 4, total: 9, totalPages: 3 }),
        {
            page: 2,
            limit: 4,
            total: 9,
            totalPages: 3,
            hasMore: true,
            nextPage: 3,
            prevPage: 1,
        }
    );

    assert.deepEqual(
        buildPaginationMeta({ page: 3, limit: 4, total: 9, totalPages: 3 }),
        {
            page: 3,
            limit: 4,
            total: 9,
            totalPages: 3,
            hasMore: false,
            nextPage: null,
            prevPage: 2,
        }
    );
});

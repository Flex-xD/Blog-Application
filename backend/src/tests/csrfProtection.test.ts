import test from "node:test";
import assert from "node:assert/strict";
import type { NextFunction, Request, Response } from "express";
import { csrfOriginCheck } from "../middleware/csrfProtection";
import { isAppError } from "../lib/AppError";

const allowedOrigins = ["http://allowed.test"];
const middleware = csrfOriginCheck(allowedOrigins);

const run = (method: string, origin?: string) =>
    new Promise<unknown>((resolve) => {
        const req = {
            method,
            get: (header: string) => (header === "origin" ? origin : undefined),
        } as unknown as Request;
        const next = (error?: unknown) => resolve(error);
        middleware(req, {} as Response, next as NextFunction);
    });

test("allows safe methods without an Origin header", async () => {
    for (const method of ["GET", "HEAD", "OPTIONS"]) {
        assert.equal(await run(method), undefined);
    }
});

test("allows an unsafe request from an allowed Origin", async () => {
    assert.equal(await run("POST", "http://allowed.test"), undefined);
});

test("rejects unsafe requests with a missing or wrong Origin", async () => {
    for (const origin of [undefined, "http://evil.test"]) {
        const error = await run("POST", origin);
        assert.ok(isAppError(error));
        assert.equal(error.statusCode, 403);
        assert.equal(error.message, "Request origin is not allowed");
    }
});

import test, { after, before, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import express from "express";
import cookieParser from "cookie-parser";
import jwt from "jsonwebtoken";
import { Types } from "mongoose";
import blogRouter from "../routes/blogRoutes";
import socialRoutes from "../routes/socialRoutes";
import userActivityRouter from "../routes/userActivityRoutes";
import RevokedToken from "../models/revokedTokenModel";
import { errorHandler, notFoundHandler } from "../middleware/errorHandler";

process.env.JWT_SECRET = "test-secret";

const originalExists = RevokedToken.exists;

let revokedTokenHashes: Set<string>;
let revokedLookups: string[];

let server: Server;
let baseUrl: string;

const UNAUTHORIZED_MSG = "Unauthorized access , please try again !";
const BAD_SESSION_MSG = "Session is invalid or has expired , please log in again !";

const buildApp = () => {
    const app = express();
    app.use(express.json());
    app.use(cookieParser());
    app.use("/api/blog", blogRouter);
    app.use("/api/social", socialRoutes);
    app.use("/api/user", userActivityRouter);
    app.use(notFoundHandler);
    app.use(errorHandler);
    return app;
};

const signToken = (
    userId: string,
    options: { expiresIn?: number } = { expiresIn: 300 }
) =>
    jwt.sign({ userId, email: "reader@example.com" }, "test-secret", {
        ...options,
        jwtid: randomUUID(),
    });

const request = (method: string, path: string, cookie?: string) =>
    fetch(`${baseUrl}${path}`, {
        method,
        headers: cookie ? { Cookie: cookie } : undefined,
    });

const assertUnauthorized = async (
    method: string,
    path: string,
    msg: string,
    cookie?: string
) => {
    const res = await request(method, path, cookie);
    const body = await res.json();

    assert.equal(res.status, 401, `${method} ${path}`);
    assert.equal(body.statusCode, 401, `${method} ${path}`);
    assert.equal(body.success, false, `${method} ${path}`);
    assert.equal(body.data, null, `${method} ${path}`);
    assert.equal(body.msg, msg, `${method} ${path}`);
};

before(async () => {
    RevokedToken.exists = (async (filter: { tokenHash?: string }) => {
        if (filter?.tokenHash) revokedLookups.push(filter.tokenHash);
        return filter?.tokenHash && revokedTokenHashes.has(filter.tokenHash)
            ? { _id: new Types.ObjectId() }
            : null;
    }) as unknown as typeof RevokedToken.exists;

    await new Promise<void>((resolve) => {
        server = buildApp().listen(0, "127.0.0.1", () => {
            const { port } = server.address() as AddressInfo;
            baseUrl = `http://127.0.0.1:${port}`;
            resolve();
        });
    });
});

beforeEach(() => {
    revokedTokenHashes = new Set();
    revokedLookups = [];
});

after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    RevokedToken.exists = originalExists;
});

test("every protected route answers 401 when the token cookie is missing", async () => {
    const id = new Types.ObjectId().toString();
    const routes: Array<[string, string]> = [
        ["GET", "/api/blog/feed"],
        ["GET", "/api/blog/following-blogs"],
        ["GET", "/api/blog/popular-blogs"],
        ["GET", "/api/blog/user-blogs"],
        ["GET", "/api/blog/saves"],
        ["GET", "/api/blog/search?query=hello"],
        ["POST", "/api/blog/create"],
        ["POST", `/api/blog/${id}/save-blog`],
        ["POST", `/api/blog/${id}/unsave-blog`],
        ["DELETE", `/api/blog/${id}/delete-blog`],
        ["POST", `/api/blog/${id}/like`],
        ["POST", `/api/blog/${id}/unlike`],
        ["POST", `/api/blog/${id}/comment`],
        ["GET", "/api/social/follow-suggestions"],
        ["GET", "/api/social/popular-follow-suggestions"],
        ["GET", "/api/social/search-users?query=hello"],
        ["GET", "/api/social/trending-topics"],
        ["POST", "/api/social/update-profile-picture"],
        ["GET", "/api/user/user-data"],
        ["POST", `/api/user/${id}/follow`],
        ["POST", `/api/user/${id}/unfollow`],
    ];

    for (const [method, path] of routes) {
        await assertUnauthorized(method, path, UNAUTHORIZED_MSG);
    }
});

test("an expired token is rejected on a protected route", async () => {
    const token = signToken(new Types.ObjectId().toString(), { expiresIn: -60 });

    await assertUnauthorized(
        "GET",
        "/api/blog/feed",
        BAD_SESSION_MSG,
        `token=${token}`
    );
});

test("a tampered token is rejected on a protected route", async () => {
    const token = signToken(new Types.ObjectId().toString());

    await assertUnauthorized(
        "GET",
        "/api/social/follow-suggestions",
        BAD_SESSION_MSG,
        `token=${token}tampered`
    );
});

test("a token with an invalid user id is rejected", async () => {
    const token = signToken("not-an-object-id");

    await assertUnauthorized(
        "GET",
        "/api/user/user-data",
        "UserId not found !",
        `token=${token}`
    );
});

test("a revoked token is rejected through the real route stack", async () => {
    const token = signToken(new Types.ObjectId().toString());
    const tokenHash = createHash("sha256").update(token).digest("hex");
    revokedTokenHashes.add(tokenHash);

    await assertUnauthorized(
        "DELETE",
        `/api/blog/${new Types.ObjectId().toString()}/delete-blog`,
        BAD_SESSION_MSG,
        `token=${token}`
    );
    assert.deepEqual(revokedLookups, [tokenHash]);
});

import test, { after, before, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import express from "express";
import cookieParser from "cookie-parser";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { Types } from "mongoose";
import User from "../models/userModel";
import RevokedToken from "../models/revokedTokenModel";
import authRouter from "../routes/authRoutes";
import { errorHandler, notFoundHandler } from "../middleware/errorHandler";

process.env.JWT_SECRET = "test-secret";

const originalFindOne = User.findOne;
const originalCreate = User.create;
const originalUpdateOne = RevokedToken.updateOne;
const originalExists = RevokedToken.exists;

interface FakeUser {
    _id: Types.ObjectId;
    username: string;
    email: string;
    password: string;
    toObject: () => Record<string, unknown>;
}

let findOneResult: FakeUser | null;
let createCalls: Record<string, unknown>[];
let revokedWrites: { filter: Record<string, unknown>; update: Record<string, unknown>; options: unknown }[];
let passwordHash: string;

let server: Server;
let baseUrl: string;

const getSetCookies = (res: { headers: { getSetCookie: () => string[] } }) =>
    res.headers.getSetCookie();

const getTokenCookie = (res: { headers: { getSetCookie: () => string[] } }) => {
    const setCookie = getSetCookies(res).find((value) => value.startsWith("token="));
    if (!setCookie) return { token: null, setCookie: null };

    return {
        token: setCookie.split(";")[0].slice("token=".length),
        setCookie,
    };
};

const post = (
    path: string,
    body?: unknown,
    headers: Record<string, string> = {}
) =>
    fetch(`${baseUrl}${path}`, {
        method: "POST",
        headers: {
            ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
            ...headers,
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
    });

const makeUser = (overrides: Partial<FakeUser> = {}): FakeUser => {
    const _id = new Types.ObjectId();
    const user: FakeUser = {
        _id,
        username: "reader",
        email: "reader@example.com",
        password: passwordHash,
        toObject: () => ({
            _id,
            username: user.username,
            email: user.email,
            password: user.password,
        }),
        ...overrides,
    };
    return user;
};

before(async () => {
    passwordHash = await bcrypt.hash("secret123", 10);

    User.findOne = (async () => findOneResult) as unknown as typeof User.findOne;
    User.create = (async (doc: Record<string, unknown>) => {
        createCalls.push(doc);
        const _id = new Types.ObjectId();
        return {
            _id,
            ...doc,
            toObject: () => ({ _id, ...doc, password: "hashed-password" }),
        };
    }) as unknown as typeof User.create;

    RevokedToken.updateOne = (async (
        filter: Record<string, unknown>,
        update: Record<string, unknown>,
        options: unknown
    ) => {
        revokedWrites.push({ filter, update, options });
        return { acknowledged: true };
    }) as unknown as typeof RevokedToken.updateOne;
    RevokedToken.exists = (async () => null) as unknown as typeof RevokedToken.exists;

    const app = express();
    app.use(express.json());
    app.use(cookieParser());
    app.use("/api/auth", authRouter);
    app.use(notFoundHandler);
    app.use(errorHandler);

    await new Promise<void>((resolve) => {
        server = app.listen(0, "127.0.0.1", () => {
            const { port } = server.address() as AddressInfo;
            baseUrl = `http://127.0.0.1:${port}`;
            resolve();
        });
    });
});

beforeEach(() => {
    findOneResult = null;
    createCalls = [];
    revokedWrites = [];
});

after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    User.findOne = originalFindOne;
    User.create = originalCreate;
    RevokedToken.updateOne = originalUpdateOne;
    RevokedToken.exists = originalExists;
});

test("POST /api/auth/register returns 201, the public user and the session cookie", async () => {
    const res = await post("/api/auth/register", {
        email: "new@example.com",
        username: "new_user",
        password: "secret123",
    });
    const body = await res.json();

    assert.equal(res.status, 201);
    assert.equal(body.statusCode, 201);
    assert.equal(body.success, true);
    assert.equal(body.msg, "User Registered !");
    assert.equal(body.data.email, "new@example.com");
    assert.equal(body.data.username, "new_user");
    assert.equal("password" in body.data, false);
    assert.equal(createCalls.length, 1);
    assert.equal(createCalls[0].email, "new@example.com");

    const { token, setCookie } = getTokenCookie(res);
    assert.ok(token);
    assert.ok(setCookie);
    assert.match(setCookie, /HttpOnly/i);
    assert.match(setCookie, /SameSite=Lax/i);
    assert.match(setCookie, /Max-Age=259200/);

    const payload = jwt.verify(token, "test-secret") as { userId: string; email: string };
    assert.equal(payload.userId, body.data._id);
    assert.equal(payload.email, "new@example.com");
});

test("POST /api/auth/register rejects missing fields with the 400 envelope", async () => {
    const res = await post("/api/auth/register", { email: "new@example.com" });
    const body = await res.json();

    assert.equal(res.status, 400);
    assert.equal(body.statusCode, 400);
    assert.equal(body.success, false);
    assert.equal(body.msg, "Please fill in all the fields !");
    assert.equal(body.data, null);
    assert.equal(getTokenCookie(res).setCookie, null);
    assert.equal(createCalls.length, 0);
});

test("POST /api/auth/register rejects an existing email", async () => {
    findOneResult = makeUser({ email: "taken@example.com", username: "other" });

    const res = await post("/api/auth/register", {
        email: "taken@example.com",
        username: "new_user",
        password: "secret123",
    });
    const body = await res.json();

    assert.equal(res.status, 400);
    assert.equal(body.success, false);
    assert.equal(body.msg, "Email already exists!");
    assert.equal(createCalls.length, 0);
});

test("POST /api/auth/register rejects an invalid username and a weak password", async () => {
    const badUsername = await post("/api/auth/register", {
        email: "new@example.com",
        username: "Bad Name",
        password: "secret123",
    });
    const usernameBody = await badUsername.json();

    assert.equal(badUsername.status, 400);
    assert.equal(
        usernameBody.msg,
        "Username can only contain lowercase letters, underscores (_), and dots (.)"
    );

    const weakPassword = await post("/api/auth/register", {
        email: "new@example.com",
        username: "new_user",
        password: "abcdef",
    });
    const passwordBody = await weakPassword.json();

    assert.equal(weakPassword.status, 400);
    assert.equal(
        passwordBody.msg,
        "Password must contain at least one letter and one number !"
    );
    assert.equal(createCalls.length, 0);
});

test("POST /api/auth/login returns 200, the public user and the session cookie", async () => {
    const user = makeUser();
    findOneResult = user;

    const res = await post("/api/auth/login", {
        email: "reader@example.com",
        password: "secret123",
    });
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.statusCode, 200);
    assert.equal(body.success, true);
    assert.equal(body.msg, "User logged In !");
    assert.equal(body.data._id, user._id.toString());
    assert.equal(body.data.username, "reader");
    assert.equal("password" in body.data, false);

    const { token, setCookie } = getTokenCookie(res);
    assert.ok(token);
    assert.match(setCookie ?? "", /HttpOnly/i);
    assert.match(setCookie ?? "", /SameSite=Lax/i);

    const payload = jwt.verify(token, "test-secret") as { userId: string; email: string };
    assert.equal(payload.userId, user._id.toString());
    assert.equal(payload.email, "reader@example.com");
});

test("POST /api/auth/login rejects a wrong password", async () => {
    findOneResult = makeUser();

    const res = await post("/api/auth/login", {
        email: "reader@example.com",
        password: "wrong123",
    });
    const body = await res.json();

    assert.equal(res.status, 400);
    assert.equal(body.success, false);
    assert.equal(body.msg, "Invalid credentials !");
    assert.equal(body.data, null);
    assert.equal(getTokenCookie(res).setCookie, null);
});

test("POST /api/auth/login rejects an unknown user", async () => {
    const res = await post("/api/auth/login", {
        email: "nobody@example.com",
        password: "secret123",
    });
    const body = await res.json();

    assert.equal(res.status, 400);
    assert.equal(body.success, false);
    assert.equal(body.msg, "User does not exist !");
    assert.equal(getTokenCookie(res).setCookie, null);
});

test("POST /api/auth/logout revokes the token and clears the cookie", async () => {
    const token = jwt.sign(
        { userId: new Types.ObjectId().toString(), email: "reader@example.com" },
        "test-secret",
        { expiresIn: 300, jwtid: randomUUID() }
    );
    const decoded = jwt.decode(token) as { exp: number };

    const res = await post("/api/auth/logout", undefined, { Cookie: `token=${token}` });
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.statusCode, 200);
    assert.equal(body.success, true);
    assert.equal(body.msg, "User Logged Out !");
    assert.equal(body.data, null);

    const [{ setCookie }] = getSetCookies(res).map((value) => ({ setCookie: value }));
    assert.match(setCookie, /^token=;/);

    const expectedHash = createHash("sha256").update(token).digest("hex");
    assert.equal(revokedWrites.length, 1);
    assert.deepEqual(revokedWrites[0].filter, { tokenHash: expectedHash });
    assert.deepEqual(revokedWrites[0].options, { upsert: true });

    const update = revokedWrites[0].update as {
        $setOnInsert: { tokenHash: string; expiresAt: Date };
    };
    assert.equal(update.$setOnInsert.tokenHash, expectedHash);
    assert.equal(update.$setOnInsert.expiresAt.getTime(), decoded.exp * 1000);
});

test("POST /api/auth/logout without a token still clears the cookie and revokes nothing", async () => {
    const res = await post("/api/auth/logout");
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.msg, "User Logged Out !");
    assert.equal(body.data, null);
    assert.equal(revokedWrites.length, 0);

    const setCookies = getSetCookies(res);
    assert.ok(setCookies.some((value) => /^token=;/.test(value)));
});

test("POST /api/auth/logout ignores an invalid token", async () => {
    const res = await post("/api/auth/logout", undefined, { Cookie: "token=not-a-token" });
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.msg, "User Logged Out !");
    assert.equal(revokedWrites.length, 0);
});

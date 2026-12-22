import test, { after, before, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import express from "express";
import cookieParser from "cookie-parser";
import jwt from "jsonwebtoken";
import { Types } from "mongoose";
import User from "../models/userModel";
import Blog from "../models/blogModel";
import RevokedToken from "../models/revokedTokenModel";
import blogRouter from "../routes/blogRoutes";
import userActivityRouter from "../routes/userActivityRoutes";
import { errorHandler, notFoundHandler } from "../middleware/errorHandler";

process.env.JWT_SECRET = "test-secret";

const originalUserFindById = User.findById;
const originalBlogFindById = Blog.findById;
const originalBlogFindByIdAndDelete = Blog.findByIdAndDelete;
const originalExists = RevokedToken.exists;

/** Makes a value awaitable and chainable like a Mongoose query. */
const queryResult = (value: unknown) => {
    const query = {
        select: () => query,
        session: () => query,
        populate: () => query,
        then: (
            resolve: (value: unknown) => unknown,
            reject?: (reason: unknown) => unknown
        ) => Promise.resolve(value).then(resolve, reject),
    };
    return query;
};

let server: Server;
let baseUrl: string;
let userId: string;
let token: string;

const makeUser = (overrides: Record<string, unknown> = {}) => ({
    _id: new Types.ObjectId(userId),
    username: "reader",
    profilePicture: { url: "" },
    userBlogs: [],
    saves: [],
    save: async () => undefined,
    ...overrides,
});

const makeBlog = (blogId: string, overrides: Record<string, unknown> = {}) => ({
    _id: new Types.ObjectId(blogId),
    title: "A post",
    body: "Text",
    ...overrides,
});

const stubUser = (user: ReturnType<typeof makeUser>) => {
    User.findById = (() => queryResult(user)) as unknown as typeof User.findById;
};

const stubBlog = (blog: ReturnType<typeof makeBlog> | null) => {
    Blog.findById = (() => queryResult(blog)) as unknown as typeof Blog.findById;
};

const requestWithUser = (method: string, path: string) =>
    fetch(`${baseUrl}${path}`, {
        method,
        headers: {
            Cookie: `token=${token}`,
            ...(method === "POST" || method === "DELETE"
                ? { "Content-Type": "application/json" }
                : {}),
        },
    });

before(async () => {
    userId = new Types.ObjectId().toString();

    User.findById = (() => queryResult(null)) as unknown as typeof User.findById;
    Blog.findById = (() => queryResult(null)) as unknown as typeof Blog.findById;
    Blog.findByIdAndDelete = (async () => null) as unknown as typeof Blog.findByIdAndDelete;
    RevokedToken.exists = (async () => null) as unknown as typeof RevokedToken.exists;

    const app = express();
    app.use(express.json());
    app.use(cookieParser());
    app.use("/api/blog", blogRouter);
    app.use("/api/user", userActivityRouter);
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
    token = jwt.sign(
        { userId, email: "reader@example.com" },
        "test-secret",
        { expiresIn: 300, jwtid: randomUUID() }
    );
    User.findById = (() => queryResult(null)) as unknown as typeof User.findById;
    Blog.findById = (() => queryResult(null)) as unknown as typeof Blog.findById;
    Blog.findByIdAndDelete = (async () => null) as unknown as typeof Blog.findByIdAndDelete;
});

after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    User.findById = originalUserFindById;
    Blog.findById = originalBlogFindById;
    Blog.findByIdAndDelete = originalBlogFindByIdAndDelete;
    RevokedToken.exists = originalExists;
});

test("DELETE /api/blog/:id/delete-blog forbids deleting a blog the user does not own", async () => {
    let deleted = false;
    Blog.findByIdAndDelete = (async () => {
        deleted = true;
        return null;
    }) as unknown as typeof Blog.findByIdAndDelete;

    const ownedBlogId = new Types.ObjectId().toString();
    const targetId = new Types.ObjectId().toString();
    const user = makeUser({ userBlogs: [{ _id: new Types.ObjectId(ownedBlogId) }] });
    stubUser(user);
    stubBlog(makeBlog(targetId));

    const res = await requestWithUser("DELETE", `/api/blog/${targetId}/delete-blog`);
    const body = await res.json();

    assert.equal(res.status, 403);
    assert.equal(body.statusCode, 403);
    assert.equal(body.success, false);
    assert.equal(body.data, null);
    assert.equal(body.msg, "You are not authorized to delete this blog");
    assert.equal(deleted, false);
});

test("DELETE /api/blog/:id/delete-blog deletes an owned blog", async () => {
    const blogId = new Types.ObjectId().toString();
    let deletedBlogId: string | null = null;
    let saveCalls = 0;

    const user = makeUser({
        userBlogs: [{ _id: new Types.ObjectId(blogId) }],
        save: async () => {
            saveCalls += 1;
        },
    });
    stubUser(user);
    stubBlog(makeBlog(blogId));
    Blog.findByIdAndDelete = (async (id: string) => {
        deletedBlogId = id;
        return makeBlog(blogId);
    }) as unknown as typeof Blog.findByIdAndDelete;

    const res = await requestWithUser("DELETE", `/api/blog/${blogId}/delete-blog`);
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.statusCode, 200);
    assert.equal(body.success, true);
    assert.equal(body.msg, "Blog deleted successfully");
    assert.equal(body.data, null);
    assert.equal(deletedBlogId, blogId);
    assert.equal(saveCalls, 1);
    assert.deepEqual(user.userBlogs, []);
});

test("DELETE /api/blog/:id/delete-blog returns 404 when the blog is missing", async () => {
    const blogId = new Types.ObjectId().toString();
    const user = makeUser({
        userBlogs: [{ _id: new Types.ObjectId(blogId) }],
    });
    stubUser(user);
    stubBlog(null);

    const res = await requestWithUser("DELETE", `/api/blog/${blogId}/delete-blog`);
    const body = await res.json();

    assert.equal(res.status, 404);
    assert.equal(body.success, false);
    assert.equal(body.msg, "Blog not found");
});

test("POST /api/blog/:id/save-blog rejects an invalid blog id", async () => {
    const res = await requestWithUser("POST", "/api/blog/not-an-id/save-blog");
    const body = await res.json();

    assert.equal(res.status, 400);
    assert.equal(body.success, false);
    assert.equal(body.msg, "Invalid blog ID");
});

test("POST /api/blog/:id/save-blog rejects a repeated save", async () => {
    const blogId = new Types.ObjectId().toString();
    const user = makeUser({ saves: [new Types.ObjectId(blogId)] });
    stubUser(user);
    stubBlog(makeBlog(blogId));

    const res = await requestWithUser("POST", `/api/blog/${blogId}/save-blog`);
    const body = await res.json();

    assert.equal(res.status, 409);
    assert.equal(body.success, false);
    assert.equal(body.msg, "Blog already saved");
});

test("POST /api/blog/:id/save-blog saves the blog once", async () => {
    const blogId = new Types.ObjectId().toString();
    let saveCalls = 0;
    const user = makeUser({
        save: async () => {
            saveCalls += 1;
        },
    });
    stubUser(user);
    stubBlog(makeBlog(blogId));

    const res = await requestWithUser("POST", `/api/blog/${blogId}/save-blog`);
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.msg, "Blog saved successfully");
    assert.equal(body.data.blogId, blogId);
    assert.equal(saveCalls, 1);
    assert.equal(user.saves.length, 1);
    assert.equal(String(user.saves[0]), blogId);
});

test("POST /api/blog/:id/unsave-blog rejects a blog that is not saved", async () => {
    const blogId = new Types.ObjectId().toString();
    const user = makeUser({ saves: [] });
    stubUser(user);
    stubBlog(makeBlog(blogId));

    const res = await requestWithUser("POST", `/api/blog/${blogId}/unsave-blog`);
    const body = await res.json();

    assert.equal(res.status, 409);
    assert.equal(body.success, false);
    assert.equal(body.msg, "Blog is not saved by this user");
});

test("POST /api/user/:id/follow rejects following yourself", async () => {
    const res = await requestWithUser("POST", `/api/user/${userId}/follow`);
    const body = await res.json();

    assert.equal(res.status, 409);
    assert.equal(body.success, false);
    assert.equal(body.msg, "You cannot follow yourself!");
});

test("POST /api/user/:id/follow rejects an invalid target id", async () => {
    const res = await requestWithUser("POST", "/api/user/not-an-id/follow");
    const body = await res.json();

    assert.equal(res.status, 404);
    assert.equal(body.success, false);
    assert.equal(body.msg, "User to follow ID is required!");
});

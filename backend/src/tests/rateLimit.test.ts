import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { createRateLimiter } from "../middleware/rateLimit";
import { errorHandler } from "../middleware/errorHandler";

const listen = (app: express.Express) =>
    new Promise<{ server: Server; baseUrl: string }>((resolve) => {
        const server = app.listen(0, "127.0.0.1", () => {
            const { port } = server.address() as AddressInfo;
            resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
        });
    });

test("returns the 429 envelope after the request limit is reached", async () => {
    const app = express();
    const limiter = createRateLimiter({ windowMs: 60_000, limit: 2 });
    app.post("/limited", limiter, (_req, res) => {
        res.status(200).json({ success: true });
    });
    app.use(errorHandler);

    const { server, baseUrl } = await listen(app);
    try {
        const first = await fetch(`${baseUrl}/limited`, { method: "POST" });
        const second = await fetch(`${baseUrl}/limited`, { method: "POST" });
        const third = await fetch(`${baseUrl}/limited`, { method: "POST" });
        const body = await third.json();

        assert.equal(first.status, 200);
        assert.equal(second.status, 200);
        assert.equal(third.status, 429);
        assert.equal(body.statusCode, 429);
        assert.equal(body.success, false);
        assert.equal(body.data, null);
        assert.match(body.msg, /Too many requests/);
        assert.ok(third.headers.get("ratelimit"));
    } finally {
        await new Promise<void>((resolve) => server.close(() => resolve()));
    }
});

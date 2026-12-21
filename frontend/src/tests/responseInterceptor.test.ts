import test from "node:test";
import assert from "node:assert/strict";
import type { AxiosError } from "axios";

const storage = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", {
    value: {
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, value: string) => {
            storage.set(key, value);
        },
        removeItem: (key: string) => {
            storage.delete(key);
        },
    },
    configurable: true,
});

const responseError = (status: number) =>
    ({ response: { status } }) as AxiosError;

test("a 401 response clears the auth state", async () => {
    const { useAppStore } = await import("../store");
    const { handleResponseError } = await import("../api/responseInterceptor");

    useAppStore.getState().setIsAuthenticated(true);
    await assert.rejects(handleResponseError(responseError(401)));
    assert.equal(useAppStore.getState().isAuthenticated, false);
});

test("other error statuses keep the auth state", async () => {
    const { useAppStore } = await import("../store");
    const { handleResponseError } = await import("../api/responseInterceptor");

    useAppStore.getState().setIsAuthenticated(true);
    await assert.rejects(handleResponseError(responseError(403)));
    assert.equal(useAppStore.getState().isAuthenticated, true);
});

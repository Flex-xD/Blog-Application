import test from "node:test";
import assert from "node:assert/strict";
import { getTrustProxy, requireEnv } from "../config/env";

const ENV_NAME = "TEST_REQUIRED_ENV_FOR_UNIT_TEST";

test("requireEnv throws with the names of the missing variables", () => {
    delete process.env[ENV_NAME];

    assert.throws(() => requireEnv([ENV_NAME]), new RegExp(ENV_NAME));
});

test("requireEnv accepts variables that are set and not empty", () => {
    process.env[ENV_NAME] = "value";
    try {
        assert.doesNotThrow(() => requireEnv([ENV_NAME]));
    } finally {
        delete process.env[ENV_NAME];
    }
});

test("getTrustProxy returns false when TRUST_PROXY is empty", () => {
    const previous = process.env.TRUST_PROXY;
    delete process.env.TRUST_PROXY;
    try {
        assert.equal(getTrustProxy(), false);
        assert.equal(getTrustProxy(""), false);
        assert.equal(getTrustProxy("   "), false);
    } finally {
        if (previous !== undefined) process.env.TRUST_PROXY = previous;
    }
});

test("getTrustProxy reads a hop count and rejects bad values", () => {
    assert.equal(getTrustProxy("1"), 1);
    assert.equal(getTrustProxy(" 2 "), 2);
    assert.throws(() => getTrustProxy("true"));
    assert.throws(() => getTrustProxy("0"));
    assert.throws(() => getTrustProxy("-1"));
    assert.throws(() => getTrustProxy("1.5"));
});

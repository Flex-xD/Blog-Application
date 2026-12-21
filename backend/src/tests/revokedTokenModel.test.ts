import test from "node:test";
import assert from "node:assert/strict";
import RevokedToken from "../models/revokedTokenModel";

test("revoked token hashes are unique and expire through a TTL index", () => {
    const schema = RevokedToken.schema;

    assert.equal(schema.path("tokenHash").options.unique, true);

    const ttlIndex = schema.indexes().find(([fields]) => fields.expiresAt === 1);
    assert.ok(ttlIndex);
    assert.equal(ttlIndex[1].expireAfterSeconds, 0);
});

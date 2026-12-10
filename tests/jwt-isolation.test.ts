import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  signAdminSessionToken,
  signSessionToken,
  verifyAdminSessionToken,
  verifySessionToken,
} from "@/lib/jwt";

describe("JWT Session Role Isolation", () => {
  it("prevents org tokens from passing admin verification and vice versa", async () => {
    process.env.JWT_SECRET =
      process.env.JWT_SECRET ||
      "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

    const orgToken = await signSessionToken({
      sub: "org_123",
      email: "org@example.com",
    });
    const adminToken = await signAdminSessionToken({
      sub: "adm_123",
      email: "admin@example.com",
    });

    assert.deepEqual(await verifySessionToken(orgToken), {
      sub: "org_123",
      email: "org@example.com",
    });
    assert.equal(await verifyAdminSessionToken(orgToken), null);

    assert.deepEqual(await verifyAdminSessionToken(adminToken), {
      sub: "adm_123",
      email: "admin@example.com",
    });
    assert.equal(await verifySessionToken(adminToken), null);
  });
});

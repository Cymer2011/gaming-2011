import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { validateContact, validateEmail, validateRegister } from "../lib/validation.mjs";
import { ownsRecord } from "../lib/ownership.mjs";

process.env.JWT_SECRET = randomBytes(32).toString("hex");
const { signToken, verifyToken, getTokenFromRequest, hashPassword, comparePassword } = await import("../lib/auth.mjs");

test("bcrypt password hashes verify without storing the original password", async () => {
  const hash = await hashPassword("a-correct-test-password");
  assert.match(hash, /^\$2[aby]\$/);
  assert.equal(await comparePassword("a-correct-test-password", hash), true);
  assert.equal(await comparePassword("wrong-password", hash), false);
});

test("session tokens are signed, scoped by user ID, and reject tampering", () => {
  const token = signToken({ id: "account-a", ver: 0 });
  assert.equal(verifyToken(token)?.id, "account-a");
  assert.equal(verifyToken(`${token}tampered`), null);
  assert.equal(getTokenFromRequest(new Request("http://local.test", { headers: { cookie: `other=x; token=${token}` } })), token);
});

test("record ownership never matches a different or anonymous user", () => {
  assert.equal(ownsRecord("user-a", { userId: "user-a" }), true);
  assert.equal(ownsRecord("user-a", { userId: "user-b" }), false);
  assert.equal(ownsRecord(null, { userId: "user-a" }), false);
  assert.equal(ownsRecord("user-a", { userId: null }), false);
});

test("registration and inquiry validation enforce lengths and allowed categories", () => {
  assert.equal(Object.keys(validateRegister({ name: "Gamer", email: "gamer@example.com", password: "long-enough-password" })).length, 0);
  assert.equal(validateRegister({ name: "x", email: "bad", password: "short" }).password !== undefined, true);
  assert.equal(validateEmail("gamer@example.com"), true);
  assert.equal(Object.keys(validateContact({ name: "Player", email: "player@example.com", message: "A clear project request", category: "co-dev", budgetRange: "5k-15k", timeline: "1-3-months" })).length, 0);
  assert.equal(validateContact({ name: "Player", email: "player@example.com", message: "A clear project request", category: "admin" }).category !== undefined, true);
});

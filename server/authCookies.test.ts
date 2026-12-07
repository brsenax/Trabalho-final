import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { test } from "node:test";
import type { Response } from "express";

process.env.JWT_SECRET = randomBytes(32).toString("base64url");
const { definirCookiesDeAutenticacao } = await import("./authCookies.js");

test("cookie JWT é HttpOnly e ambos os cookies têm escopo e expiração definidos", () => {
  const cookies: Array<{ name: string; value: string; options: Record<string, unknown> }> = [];
  const response = {
    cookie: (name: string, value: string, options: Record<string, unknown>) => {
      cookies.push({ name, value, options });
    },
  } as unknown as Response;

  definirCookiesDeAutenticacao(response, "jwt", "csrf");

  assert.equal(cookies.length, 2);
  assert.equal(cookies[0].name, "access_token");
  assert.equal(cookies[0].options.httpOnly, true);
  assert.equal(cookies[0].options.sameSite, "lax");
  assert.equal(cookies[0].options.path, "/api");
  assert.equal(cookies[1].name, "csrf_token");
  assert.equal(cookies[1].options.httpOnly, false);
  assert.equal(cookies[1].options.path, "/");
  assert.equal(cookies[0].options.maxAge, cookies[1].options.maxAge);
});

import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { test } from "node:test";
import type { Request, Response } from "express";
import { ErroProibido } from "../errors.js";

process.env.JWT_SECRET = randomBytes(32).toString("base64url");
const { exigirCsrf } = await import("./authMiddleware.js");

function request(method: string, csrfCookie?: string, csrfHeader?: string): Request {
  return {
    method,
    headers: { cookie: csrfCookie ? `csrf_token=${csrfCookie}` : "" },
    get: () => csrfHeader,
  } as unknown as Request;
}

test("CSRF exige cookie e cabeçalho iguais em requisições que alteram estado", () => {
  let erro: unknown;
  exigirCsrf(request("POST", "token-csrf"), {} as Response, (resultado) => { erro = resultado; });
  assert.ok(erro instanceof ErroProibido);

  erro = undefined;
  exigirCsrf(request("POST", "token-csrf", "token-csrf"), {} as Response, (resultado) => { erro = resultado; });
  assert.equal(erro, undefined);
});

test("CSRF não bloqueia requisições seguras de leitura", () => {
  let erro: unknown;
  exigirCsrf(request("GET"), {} as Response, (resultado) => { erro = resultado; });
  assert.equal(erro, undefined);
});

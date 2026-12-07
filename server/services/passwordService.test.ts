import assert from "node:assert/strict";
import { test } from "node:test";
import { hashSenha, verificarSenha } from "./passwordService.js";

test("hash de senha valida a senha correta sem armazená-la em texto puro", async () => {
  const hash = await hashSenha("senha-segura-123");

  assert.notEqual(hash, "senha-segura-123");
  assert.match(hash, /^scrypt\$/);
  assert.deepEqual(await verificarSenha(hash, "senha-segura-123"), {
    valida: true,
    precisaMigrar: false,
  });
  assert.deepEqual(await verificarSenha(hash, "senha-incorreta"), {
    valida: false,
    precisaMigrar: false,
  });
});

test("senha legada em texto puro é reconhecida para migração após login válido", async () => {
  assert.deepEqual(await verificarSenha("senha-legada", "senha-legada"), {
    valida: true,
    precisaMigrar: true,
  });
  assert.deepEqual(await verificarSenha("senha-legada", "outra-senha"), {
    valida: false,
    precisaMigrar: true,
  });
});

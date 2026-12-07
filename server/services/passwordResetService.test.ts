import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { test } from "node:test";
import { User } from "../entities/user.js";
import type { PasswordResetRepository } from "../repositories/passwordResetRepository.js";
import type { UsuarioRepository } from "../repositories/usuarioRepository.js";
import type { EmailService } from "./emailService.js";

process.env.JWT_SECRET = randomBytes(32).toString("base64url");
const { PasswordResetService } = await import("./passwordResetService.js");

class RepositorioUsuarioTeste implements UsuarioRepository {
  constructor(private usuario?: User) {}
  async listar(): Promise<User[]> { return this.usuario ? [this.usuario] : []; }
  async buscarPorEmail(): Promise<User | undefined> { return this.usuario; }
  async buscarPorId(): Promise<User | undefined> { return this.usuario; }
  async criar(usuario: User): Promise<User> { return usuario; }
  async atualizar(): Promise<void> {}
  async excluir(): Promise<void> {}
}

class RepositorioResetTeste implements PasswordResetRepository {
  tokenHash = "";
  senhaHash = "";
  usado = false;
  async criar(tokenHash: string): Promise<void> { this.tokenHash = tokenHash; }
  async consumir(tokenHash: string, senhaHash: string): Promise<boolean> {
    if (this.usado || tokenHash !== this.tokenHash) return false;
    this.usado = true;
    this.senhaHash = senhaHash;
    return true;
  }
}

test("redefinição envia token não armazenado em claro, altera senha e aceita uso único", async () => {
  const usuario = new User(1, "Pessoa", "", "pessoa@example.com", "senha-antiga");
  const repoReset = new RepositorioResetTeste();
  let linkEnviado = "";
  const emailService = {
    enviarLinkRedefinicao: async (_email: string, link: string) => { linkEnviado = link; },
  } as EmailService;
  const service = new PasswordResetService(new RepositorioUsuarioTeste(usuario), repoReset, emailService);

  await service.solicitar(usuario.email);
  const token = new URL(linkEnviado).hash.slice("#reset=".length);
  assert.equal(token.length, 43);
  assert.notEqual(repoReset.tokenHash, token);

  await service.redefinir(token, "senha-nova");
  assert.match(repoReset.senhaHash, /^scrypt\$/);
  await assert.rejects(service.redefinir(token, "senha-outra"), /Link de redefinição inválido ou expirado/);
});

test("solicitação para e-mail inexistente não envia mensagem", async () => {
  let enviada = false;
  const emailService = {
    enviarLinkRedefinicao: async () => { enviada = true; },
  } as EmailService;
  const service = new PasswordResetService(
    new RepositorioUsuarioTeste(),
    new RepositorioResetTeste(),
    emailService
  );

  await service.solicitar("inexistente@example.com");
  assert.equal(enviada, false);
});

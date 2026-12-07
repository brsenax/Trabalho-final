import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { test } from "node:test";
import { User } from "../entities/user.js";
import type { UsuarioRepository } from "../repositories/usuarioRepository.js";
import { hashSenha } from "./passwordService.js";

process.env.JWT_SECRET = randomBytes(32).toString("base64url");
const { AuthService } = await import("./authService.js");

class RepositorioUsuarioTeste implements UsuarioRepository {
  constructor(readonly usuario: User) {}

  async listar(): Promise<User[]> { return [this.usuario]; }
  async buscarPorEmail(email: string): Promise<User | undefined> {
    return email === this.usuario.email ? this.usuario : undefined;
  }
  async buscarPorId(id: number): Promise<User | undefined> {
    return id === this.usuario.id_user ? this.usuario : undefined;
  }
  async criar(usuario: User): Promise<User> { return usuario; }
  async atualizar(usuario: User): Promise<void> { this.usuario.senha = usuario.senha; }
  async excluir(): Promise<void> {}
}

test("JWT fica válido enquanto a senha permanece e é invalidado após troca", async () => {
  const usuario = new User(1, "Pessoa", "", "pessoa@example.com", await hashSenha("senha-original"));
  const auth = new AuthService(new RepositorioUsuarioTeste(usuario));
  const sessao = await auth.autenticar(usuario.email, "senha-original");

  assert.equal((await auth.validarToken(sessao.token)).id, usuario.id_user);
  usuario.senha = await hashSenha("senha-nova");
  await assert.rejects(auth.validarToken(sessao.token), /Sessão inválida ou expirada/);
});

test("login converte senha legada para hash após autenticação bem-sucedida", async () => {
  const usuario = new User(2, "Pessoa", "", "pessoa@example.com", "senha-legada");
  const auth = new AuthService(new RepositorioUsuarioTeste(usuario));

  await auth.autenticar(usuario.email, "senha-legada");

  assert.match(usuario.senha ?? "", /^scrypt\$/);
});

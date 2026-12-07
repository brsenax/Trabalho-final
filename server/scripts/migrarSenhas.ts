import { pool } from "../database/connection.js";
import { UsuarioRepositoryMysql } from "../repositories/usuarioRepositoryMysql.js";
import { hashSenha, senhaJaHasheada } from "../services/passwordService.js";

const repository = new UsuarioRepositoryMysql();

try {
  const usuarios = await repository.listar();
  let migradas = 0;

  for (const usuario of usuarios) {
    if (!usuario.senha || senhaJaHasheada(usuario.senha)) continue;
    usuario.senha = await hashSenha(usuario.senha);
    await repository.atualizar(usuario);
    migradas += 1;
  }

  console.log(`${migradas} senha(s) migrada(s) para hash scrypt.`);
} catch (erro) {
  console.error("Falha ao migrar senhas.", erro);
  process.exitCode = 1;
} finally {
  await pool.end();
}

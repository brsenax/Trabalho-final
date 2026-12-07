import jwt from "jsonwebtoken";
import type { User, Perfil } from "../entities/user.js";
import type { UsuarioRepository } from "../repositories/usuarioRepository.js";
import { ErroDeValidacao, ErroNaoAutorizado, ErroNaoEncontrado, ErroProibido } from "../errors.js";
import { JWT_EXPIRA_EM, JWT_SECRET } from "../config.js";
import { hashSenha, SENHA_MAXIMA, verificarSenha } from "./passwordService.js";
import { createHash } from "node:crypto";

function fingerprintSenha(senha: string | undefined): string {
  return createHash("sha256").update(senha ?? "").digest("hex");
}

/** Usuário sem a senha: é o único formato que sai da API. */
export type UsuarioPublico = Pick<User, "id_user" | "nome" | "telefone" | "email" | "perfil">;

export interface SessaoAutenticada {
  token: string;
  usuario: UsuarioPublico;
}

export class AuthService {
  constructor(private usuarioRepository: UsuarioRepository) {}

  async autenticar(email: string, senha: string): Promise<SessaoAutenticada> {
    const usuario = await this.usuarioRepository.buscarPorEmail(email.trim());

    if (!usuario || senha.length > SENHA_MAXIMA) {
      throw new ErroNaoAutorizado("Usuário ou senha inválidos.");
    }
    const verificacao = await verificarSenha(usuario.senha, senha);
    if (!verificacao.valida) throw new ErroNaoAutorizado("Usuário ou senha inválidos.");

    if (verificacao.precisaMigrar) {
      usuario.senha = await hashSenha(senha);
      await this.usuarioRepository.atualizar(usuario);
    }

    if (usuario.ehTecnico()) {
      // Técnico existe só para ser atribuído a chamados; ele ainda não tem telas no sistema.
      throw new ErroProibido("O acesso de técnicos ao sistema ainda não está disponível.");
    }

    const token = jwt.sign(
      { sub: String(usuario.id_user), pwd: fingerprintSenha(usuario.senha) },
      JWT_SECRET,
      { algorithm: "HS256", expiresIn: JWT_EXPIRA_EM }
    );

    return { token, usuario: this.paraPublico(usuario) };
  }

  /** Retorna quem é o dono do token (o perfil vem do repositório, não do token), ou lança ErroNaoAutorizado. */
  async validarToken(token: string): Promise<{ id: number; perfil: Perfil; usuario: UsuarioPublico }> {
    try {
      const payload = jwt.verify(token, JWT_SECRET, { algorithms: ["HS256"] });
      const id = Number(typeof payload === "string" ? NaN : payload.sub);
      const usuario = Number.isInteger(id) ? await this.usuarioRepository.buscarPorId(id) : undefined;
      const fingerprint = typeof payload === "string" ? undefined : payload.pwd;
      if (
        !usuario ||
        usuario.ehTecnico() ||
        typeof fingerprint !== "string" ||
        fingerprint !== fingerprintSenha(usuario.senha)
      ) {
        throw new Error("usuário do token não existe ou não tem acesso");
      }
      return { id: usuario.id_user, perfil: usuario.perfil, usuario: this.paraPublico(usuario) };
    } catch {
      throw new ErroNaoAutorizado("Sessão inválida ou expirada.");
    }
  }

  async redefinirSenha(email: string, novaSenha: string): Promise<void> {
    if (!novaSenha) throw new ErroDeValidacao("A nova senha é obrigatória.");
    const usuario = await this.usuarioRepository.buscarPorEmail(email.trim());
    if (!usuario) throw new ErroNaoEncontrado("Usuário não encontrado com este e-mail.");
    usuario.senha = novaSenha;
    await this.usuarioRepository.atualizar(usuario);
  }

  private paraPublico(u: User): UsuarioPublico {
    return { id_user: u.id_user, nome: u.nome, telefone: u.telefone, email: u.email, perfil: u.perfil };
  }
}

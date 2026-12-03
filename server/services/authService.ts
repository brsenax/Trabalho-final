import jwt from "jsonwebtoken";
import type { User, Perfil } from "../entities/user.js";
import type { UsuarioRepository } from "../repositories/usuarioRepository.js";
import { ErroDeValidacao, ErroNaoAutorizado, ErroNaoEncontrado } from "../errors.js";
import { JWT_EXPIRA_EM, JWT_SECRET } from "../config.js";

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

    if (!usuario || !usuario.validarSenha(senha)) {
      throw new ErroNaoAutorizado("Usuário ou senha inválidos.");
    }

    const token = jwt.sign({ sub: String(usuario.id_user) }, JWT_SECRET, {
      expiresIn: JWT_EXPIRA_EM,
    });

    return { token, usuario: this.paraPublico(usuario) };
  }

  /** Retorna quem é o dono do token (o perfil vem do repositório, não do token), ou lança ErroNaoAutorizado. */
  async validarToken(token: string): Promise<{ id: number; perfil: Perfil }> {
    try {
      const payload = jwt.verify(token, JWT_SECRET);
      const id = Number(typeof payload === "string" ? NaN : payload.sub);
      const usuario = Number.isInteger(id) ? await this.usuarioRepository.buscarPorId(id) : undefined;
      if (!usuario) {
        throw new Error("usuário do token não existe");
      }
      return { id: usuario.id_user, perfil: usuario.perfil };
    } catch {
      throw new ErroNaoAutorizado("Sessão inválida ou expirada.");
    }
  }

  /** Quem está logado (usado pela tela ao recarregar a página, já que o token fica no cookie e o JS não o enxerga). */
  async obterUsuario(id: number): Promise<UsuarioPublico> {
    const usuario = await this.usuarioRepository.buscarPorId(id);
    if (!usuario) throw new ErroNaoAutorizado("Sessão inválida ou expirada.");
    return this.paraPublico(usuario);
  }

  async redefinirSenha(email: string, novaSenha: string): Promise<void> {
    if (!novaSenha) {
      throw new ErroDeValidacao("A nova senha é obrigatória.");
    }

    const usuario =  await this.usuarioRepository.buscarPorEmail(email.trim());
    if (!usuario) {
      throw new ErroNaoEncontrado("Usuário não encontrado com este e-mail.");
    }

    usuario.senha = novaSenha;
    await this.usuarioRepository.atualizar(usuario);
  }

  private paraPublico(u: User): UsuarioPublico {
    return { id_user: u.id_user, nome: u.nome, telefone: u.telefone, email: u.email, perfil: u.perfil };
  }
}

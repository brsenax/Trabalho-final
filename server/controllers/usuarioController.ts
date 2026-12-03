import type { Request, Response } from "express";
import type { AuthService } from "../services/authService.js";
import { ErroDeValidacao } from "../errors.js";
import { NOME_COOKIE_SESSAO, OPCOES_COOKIE_SESSAO } from "../config.js";

export class UsuarioController {
  constructor(private authService: AuthService) {}

  login = async (req: Request, res: Response) => {
    const { email, senha } = req.body ?? {};
    if (typeof email !== "string" || typeof senha !== "string") {
      throw new ErroDeValidacao("E-mail e senha são obrigatórios.");
    }

    const { token, usuario } = await this.authService.autenticar(email, senha);
    // O token vai só no cookie (httpOnly); o corpo da resposta devolve apenas os dados do usuário.
    res.cookie(NOME_COOKIE_SESSAO, token, OPCOES_COOKIE_SESSAO);
    res.json({ mensagem: "Login bem-sucedido.", usuario });
  };

  /** Encerra a sessão: pede ao navegador para apagar o cookie. */
  logout = async (_req: Request, res: Response) => {
    const { maxAge: _ignorado, ...opcoes } = OPCOES_COOKIE_SESSAO; // clearCookie precisa dos mesmos atributos (path, sameSite...)
    res.clearCookie(NOME_COOKIE_SESSAO, opcoes);
    res.json({ mensagem: "Sessão encerrada." });
  };

  /** Dados de quem está logado (a rota exige login). */
  eu = async (_req: Request, res: Response) => {
    res.json({ usuario: await this.authService.obterUsuario(res.locals.usuarioId) });
  };

  recuperarSenha = async (req: Request, res: Response) => {
    const { email, novaSenha } = req.body ?? {};
    if (typeof email !== "string" || typeof novaSenha !== "string") {
      throw new ErroDeValidacao("E-mail e nova senha são obrigatórios.");
    }

    await this.authService.redefinirSenha(email, novaSenha);
    res.json({ mensagem: "Senha redefinida com sucesso!" });
  };
}

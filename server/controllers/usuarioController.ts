import type { Request, Response } from "express";
import { randomBytes } from "node:crypto";
import type { AuthService } from "../services/authService.js";
import { ErroDeValidacao } from "../errors.js";
import { definirCookiesDeAutenticacao, limparCookiesDeAutenticacao } from "../authCookies.js";
import type { PasswordResetService } from "../services/passwordResetService.js";

export class UsuarioController {
  constructor(
    private authService: AuthService,
    private passwordResetService: PasswordResetService
  ) {}

  login = async (req: Request, res: Response) => {
    const { email, senha } = req.body ?? {};
    if (typeof email !== "string" || typeof senha !== "string") {
      throw new ErroDeValidacao("E-mail e senha são obrigatórios.");
    }

    const { token, usuario } = await this.authService.autenticar(email, senha);
    definirCookiesDeAutenticacao(res, token, randomBytes(32).toString("base64url"));
    res.json({ mensagem: "Login bem-sucedido.", usuario });
  };

  sessao = (_req: Request, res: Response) => {
    res.json({ usuario: res.locals.usuario });
  };

  logout = (_req: Request, res: Response) => {
    limparCookiesDeAutenticacao(res);
    res.status(204).end();
  };

  solicitarRedefinicao = async (req: Request, res: Response) => {
    const { email } = req.body ?? {};
    if (typeof email !== "string" || !email.trim()) {
      throw new ErroDeValidacao("E-mail é obrigatório.");
    }

    await this.passwordResetService.solicitar(email);
    res.status(202).json({ mensagem: "Se o e-mail estiver cadastrado, enviaremos um link para redefinir a senha." });
  };

  redefinirSenha = async (req: Request, res: Response) => {
    const { token, novaSenha } = req.body ?? {};
    if (typeof token !== "string" || typeof novaSenha !== "string") {
      throw new ErroDeValidacao("Token e nova senha são obrigatórios.");
    }

    await this.passwordResetService.redefinir(token, novaSenha);
    limparCookiesDeAutenticacao(res);
    res.json({ mensagem: "Senha redefinida. Entre novamente com a nova senha." });
  };
}

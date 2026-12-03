import type { NextFunction, Request, Response } from "express";
import type { AuthService } from "../services/authService.js";
import { ErroNaoAutorizado, ErroProibido } from "../errors.js";
import { NOME_COOKIE_SESSAO } from "../config.js";

export function exigirLogin(authService: AuthService) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      // O token vem no cookie da sessão (lido pelo cookie-parser em req.cookies).
      const token = req.cookies?.[NOME_COOKIE_SESSAO];
      if (typeof token !== "string" || !token) {
        throw new ErroNaoAutorizado("Faça login para continuar.");
      }
      const { id, perfil } = await authService.validarToken(token);
      res.locals.usuarioId = id;
      res.locals.perfil = perfil;
      next();
    } catch (erro) {
      next(erro);
    }
  };
}

/** Usar depois de exigirLogin: só deixa passar administradores. */
export function exigirAdmin(_req: Request, res: Response, next: NextFunction) {
  if (res.locals.perfil !== "admin") {
    return next(new ErroProibido("Acesso restrito a administradores."));
  }
  next();
}

/** Usar depois de exigirLogin: deixa passar administradores e técnicos (quem atende os chamados). */
export function exigirAdminOuTecnico(_req: Request, res: Response, next: NextFunction) {
  if (res.locals.perfil !== "admin" && res.locals.perfil !== "tecnico") {
    return next(new ErroProibido("Acesso restrito à equipe de manutenção."));
  }
  next();
}

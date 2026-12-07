import type { NextFunction, Request, Response } from "express";
import { parse } from "cookie";
import { timingSafeEqual } from "node:crypto";
import type { AuthService } from "../services/authService.js";
import { ErroNaoAutorizado, ErroProibido } from "../errors.js";
import { CSRF_COOKIE, JWT_COOKIE } from "../config.js";
import { limparCookiesDeAutenticacao } from "../authCookies.js";

function validarCsrf(req: Request): boolean {
  const cookieToken = parse(req.headers.cookie ?? "")[CSRF_COOKIE];
  const headerToken = req.get("X-CSRF-Token");
  if (!cookieToken || !headerToken) return false;

  const cookieBuffer = Buffer.from(cookieToken);
  const headerBuffer = Buffer.from(headerToken);
  return cookieBuffer.length === headerBuffer.length && timingSafeEqual(cookieBuffer, headerBuffer);
}

export function exigirCsrf(req: Request, _res: Response, next: NextFunction): void {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  if (!validarCsrf(req)) return next(new ErroProibido("Token CSRF ausente ou inválido."));
  next();
}

export function exigirLogin(authService: AuthService) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const token = parse(req.headers.cookie ?? "")[JWT_COOKIE];
      if (!token) {
        throw new ErroNaoAutorizado("Faça login para continuar.");
      }
      const { id, perfil, usuario } = await authService.validarToken(token);
      if (!["GET", "HEAD", "OPTIONS"].includes(req.method) && !validarCsrf(req)) {
        throw new ErroProibido("Token CSRF ausente ou inválido.");
      }
      res.locals.usuarioId = id;
      res.locals.perfil = perfil;
      res.locals.usuario = usuario;
      next();
    } catch (erro) {
      if (erro instanceof ErroNaoAutorizado) limparCookiesDeAutenticacao(res);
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

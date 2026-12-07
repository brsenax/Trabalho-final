import type { Response } from "express";
import { CSRF_COOKIE, JWT_COOKIE, JWT_COOKIE_MAX_AGE } from "./config.js";

const secure = process.env.NODE_ENV === "production";

export function definirCookiesDeAutenticacao(res: Response, token: string, csrfToken: string): void {
  res.cookie(JWT_COOKIE, token, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/api",
    maxAge: JWT_COOKIE_MAX_AGE,
  });
  res.cookie(CSRF_COOKIE, csrfToken, {
    httpOnly: false,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: JWT_COOKIE_MAX_AGE,
  });
}

export function limparCookiesDeAutenticacao(res: Response): void {
  res.clearCookie(JWT_COOKIE, { httpOnly: true, secure, sameSite: "lax", path: "/api" });
  res.clearCookie(CSRF_COOKIE, { httpOnly: false, secure, sameSite: "lax", path: "/" });
}

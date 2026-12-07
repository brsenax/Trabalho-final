import { Router } from "express";
import type { RequestHandler } from "express";
import type { UsuarioController } from "../controllers/usuarioController.js";

export function criarUsuarioRoutes(
  controller: UsuarioController,
  exigirLogin: RequestHandler,
  exigirCsrf: RequestHandler
): Router {
  const router = Router();

  router.post("/login", controller.login);
  router.get("/sessao", exigirLogin, controller.sessao);
  router.post("/logout", exigirCsrf, controller.logout);
  router.post("/recuperar-senha", controller.solicitarRedefinicao);
  router.post("/redefinir-senha", controller.redefinirSenha);

  return router;
}

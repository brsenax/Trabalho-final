import { Router, type RequestHandler } from "express";
import type { UsuarioController } from "../controllers/usuarioController.js";

export function criarUsuarioRoutes(controller: UsuarioController, exigirLogin: RequestHandler): Router {
  const router = Router();

  router.post("/login", controller.login);
  router.post("/logout", controller.logout);
  router.get("/eu", exigirLogin, controller.eu);   // quem sou eu? (usa o cookie da sessão)
  router.post("/recuperar-senha", controller.recuperarSenha);

  return router;
}

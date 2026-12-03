import { Router, type RequestHandler } from "express";
import type { TecnicoController } from "../controllers/tecnicoController.js";

export function criarTecnicoRoutes(
  controller: TecnicoController,
  exigirLogin: RequestHandler,
  exigirAdminOuTecnico: RequestHandler
): Router {
  const router = Router();
  router.use(exigirLogin, exigirAdminOuTecnico); // a equipe de manutenção vê a lista de técnicos (para atribuir chamados)
  router.get("/", controller.listar);
  return router;
}
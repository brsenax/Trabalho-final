import { Router, type RequestHandler } from "express";
import type { RelatorioController } from "../controllers/relatorioController.js";

export function criarRelatorioRoutes(
  controller: RelatorioController,
  exigirLogin: RequestHandler,
  exigirAdmin: RequestHandler
): Router {
  const router = Router();
  router.use(exigirLogin, exigirAdmin); // relatório geral: só administrador
  router.get("/", controller.gerar);
  return router;
}
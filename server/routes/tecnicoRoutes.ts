import { Router, type RequestHandler } from "express";
import type { TecnicoController } from "../controllers/tecnicoController.js";

export function criarTecnicoRoutes(
  controller: TecnicoController,
  exigirLogin: RequestHandler,
  exigirAdmin: RequestHandler
): Router {
  const router = Router();
  router.use(exigirLogin, exigirAdmin); // só o administrador vê a lista de técnicos
  router.get("/", controller.listar);
  return router;
}
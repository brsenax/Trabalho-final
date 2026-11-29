import { Router, type RequestHandler } from "express";
import type { ChamadoController } from "../controllers/chamadoController.js";

export function criarChamadoRoutes(
  controller: ChamadoController,
  exigirLogin: RequestHandler,
  exigirAdmin: RequestHandler
): Router {
  const router = Router();

  router.use(exigirLogin); 

  router.get("/meus", controller.listarMeus);
  router.get("/meus/resumo", controller.resumoMeus);
  router.post("/", controller.criar);
  router.put("/:id", controller.atualizar);    // só o dono, e só se estiver Aberto
  router.delete("/:id", controller.excluir);   // idem

  router.get("/", exigirAdmin, controller.listarTodos);
  router.get("/resumo", exigirAdmin, controller.resumoGeral);
  router.patch("/:id/tecnico", exigirAdmin, controller.atribuirTecnico);
  router.patch("/:id/status", exigirAdmin, controller.alterarStatus);

  return router;
}

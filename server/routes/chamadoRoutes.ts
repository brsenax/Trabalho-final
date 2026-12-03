import { Router, type RequestHandler } from "express";
import type { ChamadoController } from "../controllers/chamadoController.js";

export function criarChamadoRoutes(
  controller: ChamadoController,
  exigirLogin: RequestHandler,
  exigirAdminOuTecnico: RequestHandler
): Router {
  const router = Router();

  router.use(exigirLogin); 

  router.get("/meus", controller.listarMeus);
  router.get("/meus/resumo", controller.resumoMeus);
  router.post("/", controller.criar);
  router.put("/:id", controller.atualizar);    // só o dono, e só se estiver Aberto
  router.delete("/:id", controller.excluir);   // idem

  // Equipe de manutenção (administrador e técnico): vê todos os chamados e gerencia o atendimento.
  router.get("/", exigirAdminOuTecnico, controller.listarTodos);
  router.get("/resumo", exigirAdminOuTecnico, controller.resumoGeral);
  router.patch("/:id/tecnico", exigirAdminOuTecnico, controller.atribuirTecnico);
  router.patch("/:id/status", exigirAdminOuTecnico, controller.alterarStatus);

  return router;
}

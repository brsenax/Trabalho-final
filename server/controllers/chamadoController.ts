import type { Request, Response } from "express";
import type { ChamadoService } from "../services/chamadoService.js";
import { ErroDeValidacao } from "../errors.js";

export class ChamadoController {
  constructor(private chamadoService: ChamadoService) {}

  listarTodos = async (_req: Request, res: Response) => {
    res.json(await this.chamadoService.listarTodos());
  };

  listarMeus = async (_req: Request, res: Response) => {
    res.json(await this.chamadoService.listarDoUsuario(res.locals.usuarioId));
  };

  resumoGeral = async (_req: Request, res: Response) => {
    res.json(await this.chamadoService.resumo());
  };

  resumoMeus = async (_req: Request, res: Response) => {
    res.json(await this.chamadoService.resumo(res.locals.usuarioId));
  };

  criar = async (req: Request, res: Response) => {
    const chamado = await this.chamadoService.criar(this.lerDados(req), res.locals.usuarioId);
    res.status(201).json({ mensagem: "Chamado criado com sucesso!", chamado });
  };

  atualizar = async (req: Request, res: Response) => {
    await this.chamadoService.atualizar(this.lerId(req), this.lerDados(req), res.locals.usuarioId);
    res.json({ mensagem: "Chamado atualizado com sucesso!" });
  };

  excluir = async (req: Request, res: Response) => {
    await this.chamadoService.excluir(this.lerId(req), res.locals.usuarioId);
    res.json({ mensagem: "Chamado excluído com sucesso!" });
  };

    // --- Somente administrador ---

  atribuirTecnico = async (req: Request, res: Response) => {
    const { tecnicoId } = req.body ?? {};
    if (tecnicoId !== null && !Number.isInteger(tecnicoId)) {
      throw new ErroDeValidacao("Informe o técnico (ou null para remover).");
    }
    await this.chamadoService.atribuirTecnico(this.lerId(req), tecnicoId);
    res.json({ mensagem: tecnicoId === null ? "Técnico removido do chamado." : "Técnico atribuído com sucesso!" });
  };

  alterarStatus = async (req: Request, res: Response) => {
    const { status, comentario } = req.body ?? {};
    if (typeof status !== "string") throw new ErroDeValidacao("Informe o novo status.");
    if (comentario !== undefined && typeof comentario !== "string") {
      throw new ErroDeValidacao("O comentário deve ser um texto.");
    }
    await this.chamadoService.alterarStatus(this.lerId(req), status, comentario, res.locals.usuarioId);
    res.json({ mensagem: "Status atualizado com sucesso!" });
  };

  private lerId(req: Request): number {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) throw new ErroDeValidacao("Id inválido.");
    return id;
  }

  // Confere só o TIPO dos campos; as regras de negócio ficam no service.
  private lerDados(req: Request) {
    const { titulo, descricao, setorId, categoriaId, prioridade } = req.body ?? {};

    if (typeof titulo !== "string" || typeof descricao !== "string") {
      throw new ErroDeValidacao("Título e descrição são obrigatórios.");
    }
    if (!Number.isInteger(setorId) || !Number.isInteger(categoriaId)) {
      throw new ErroDeValidacao("Setor e categoria são obrigatórios.");
    }
    if (prioridade !== undefined && typeof prioridade !== "string") {
      throw new ErroDeValidacao("A prioridade deve ser um texto.");
    }

    return { titulo, descricao, setorId, categoriaId, prioridade };
  }
}
import type { Request, Response } from "express";
import { ErroDeValidacao } from "../errors.js";
import type { RelatorioService } from "../services/relatorioService.js";

export class RelatorioController {
  constructor(private relatorioService: RelatorioService) {}

  gerar = async (req: Request, res: Response) => {
    const { de, ate } = req.query;
    if ((de !== undefined && typeof de !== "string") || (ate !== undefined && typeof ate !== "string")) {
      throw new ErroDeValidacao("Período inválido.");
    }
    res.json(await this.relatorioService.gerar(de, ate));
  };
}
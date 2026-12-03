import type { Request, Response } from "express";
import type { TecnicoService } from "../services/tecnicoService.js";

export class TecnicoController {
  constructor(private tecnicoService: TecnicoService) {}

  listar = async (_req: Request, res: Response) => {
    res.json(await this.tecnicoService.listar());
  };
}
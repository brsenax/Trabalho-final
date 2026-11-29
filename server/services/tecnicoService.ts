import type { TecnicoListado } from "../entities/tecnico.js";
import type { TecnicoRepository } from "../repositories/tecnicoRepository.js";

export class TecnicoService {
  constructor(private repository: TecnicoRepository) {}

  listar(): Promise<TecnicoListado[]> {
    return this.repository.listar();
  }
}
import type { TecnicoListado } from "../entities/tecnico.js";

export interface TecnicoRepository {
  listar(): Promise<TecnicoListado[]>;
  buscarPorId(id: number): Promise<TecnicoListado | undefined>;
}
import type { RowDataPacket } from "mysql2";
import { pool } from "../database/connection.js";
import type { TecnicoListado } from "../entities/tecnico.js";
import type { TecnicoRepository } from "./tecnicoRepository.js";

type LinhaTecnico = RowDataPacket & TecnicoListado;

export class TecnicoRepositoryMysql implements TecnicoRepository {
  async listar(): Promise<TecnicoListado[]> {
    const [linhas] = await pool.query<LinhaTecnico[]>("SELECT id, nome, telefone FROM Tecnico ORDER BY nome");
    return linhas;
  }

  async buscarPorId(id: number): Promise<TecnicoListado | undefined> {
    const [linhas] = await pool.execute<LinhaTecnico[]>("SELECT id, nome, telefone FROM Tecnico WHERE id = ?", [id]);
    return linhas[0];
  }
}
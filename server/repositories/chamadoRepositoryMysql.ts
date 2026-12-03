import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { pool } from "../database/connection.js";
import type { Chamado, ChamadoDetalhado, StatusChamado } from "../entities/chamado.js";
import { ErroDeValidacao } from "../errors.js";
import type { ChamadoRepository } from "./chamadoRepository.js";

type LinhaChamado = RowDataPacket & ChamadoDetalhado;

// Os "AS" fazem as colunas do banco virarem os nomes usados pela API.
const SELECT_DETALHADO = `
  SELECT c.id, c.titulo, c.descricao, c.prioridade, c.situacao AS status,
         c.data_abertura, c.prazo, c.id_usuario AS usuarioId,
         c.id_setor AS setorId, c.id_categoria AS categoriaId, c.id_tecnico AS tecnicoId,
         s.nome AS setor, cat.nome AS categoria, u.nome AS solicitante, t.nome AS tecnico
  FROM Chamado c
  JOIN Setor s      ON s.id   = c.id_setor
  JOIN Categoria cat ON cat.id = c.id_categoria 
  JOIN Usuario u    ON u.id   = c.id_usuario
  LEFT JOIN Tecnico t ON t.id = c.id_tecnico`;   // LEFT: chamado novo ainda não tem técnico

export class ChamadoRepositoryMysql implements ChamadoRepository {
  async salvar(chamado: Chamado): Promise<Chamado> {
    const [resultado] = await pool.execute<ResultSetHeader>(
      `INSERT INTO Chamado
         (id_usuario, id_setor, id_categoria, titulo, descricao, prioridade, situacao, data_abertura, prazo)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        chamado.usuarioId, chamado.setorId, chamado.categoriaId,
        chamado.titulo, chamado.descricao, chamado.prioridade, chamado.status,
        chamado.data_abertura, chamado.prazo,
      ]
    );
        chamado.id = resultado.insertId; // id gerado pelo AUTO_INCREMENT
    return chamado;
  }

  async atualizar(chamado: Chamado): Promise<void> {
    await pool.execute(
      `UPDATE Chamado
          SET id_setor = ?, id_categoria = ?, titulo = ?, descricao = ?, prioridade = ?, prazo = ?
        WHERE id = ?`,
      [chamado.setorId, chamado.categoriaId, chamado.titulo, chamado.descricao, chamado.prioridade, chamado.prazo, chamado.id]
    );
  }

  async excluir(id: number): Promise<void> {
    try {
      await pool.execute("DELETE FROM Chamado WHERE id = ?", [id]);
    } catch (erro) {
      // A tabela Andamento aponta para o chamado: o banco recusa apagar quem tem histórico.
      if ((erro as { code?: string }).code === "ER_ROW_IS_REFERENCED_2") {
        throw new ErroDeValidacao("Este chamado possui andamentos registrados e não pode ser excluído.");
      }
      throw erro;
    }
  }
    async atribuirTecnico(id: number, tecnicoId: number | null): Promise<void> {
    await pool.execute("UPDATE Chamado SET id_tecnico = ? WHERE id = ?", [tecnicoId, id]);
  }

  async alterarStatus(id: number, status: StatusChamado, responsavelId: number, comentario: string): Promise<void> {
    // Transação: ou muda o status E grava o andamento, ou não faz nenhum dos dois.
    const conexao = await pool.getConnection();
    try {
      await conexao.beginTransaction();
      await conexao.execute(
        "UPDATE Chamado SET situacao = ?, data_conclusao = ? WHERE id = ?",
        [status, status === "CONCLUIDO" ? new Date() : null, id]
      );
      await conexao.execute(
        "INSERT INTO Andamento (id_chamado, id_usuario, situacao, comentario) VALUES (?, ?, ?, ?)",
        [id, responsavelId, status, comentario]
      );
      await conexao.commit();
    } catch (erro) {
      await conexao.rollback();
      throw erro;
    } finally {
      conexao.release();
    }
  }

  async listar(): Promise<ChamadoDetalhado[]> {
    const [linhas] = await pool.query<LinhaChamado[]>(`${SELECT_DETALHADO} ORDER BY c.id`);
    return linhas;
  }

  async listarPorUsuario(usuarioId: number): Promise<ChamadoDetalhado[]> {
    const [linhas] = await pool.query<LinhaChamado[]>(
      `${SELECT_DETALHADO} WHERE c.id_usuario = ? ORDER BY c.id`,
      [usuarioId]
    );
    return linhas;
  }

  async buscarPorId(id: number): Promise<ChamadoDetalhado | undefined> {
    const [linhas] = await pool.query<LinhaChamado[]>(`${SELECT_DETALHADO} WHERE c.id = ?`, [id]);
    return linhas[0];
  }
}
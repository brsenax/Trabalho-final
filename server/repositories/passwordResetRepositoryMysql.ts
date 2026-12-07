import type { PoolConnection, RowDataPacket } from "mysql2/promise";
import { pool } from "../database/connection.js";
import type { PasswordResetRepository } from "./passwordResetRepository.js";

interface LinhaToken extends RowDataPacket {
  user_id: number;
}

export class PasswordResetRepositoryMysql implements PasswordResetRepository {
  async criar(tokenHash: string, userId: number): Promise<void> {
    const conexao = await pool.getConnection();
    try {
      await conexao.beginTransaction();
      await conexao.execute(
        "UPDATE PasswordResetToken SET used_at = UTC_TIMESTAMP() WHERE user_id = ? AND used_at IS NULL",
        [userId]
      );
      await conexao.execute(
        `INSERT INTO PasswordResetToken (token_hash, user_id, expires_at)
         VALUES (?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL 30 MINUTE))`,
        [tokenHash, userId]
      );
      await conexao.commit();
    } catch (erro) {
      await conexao.rollback();
      throw erro;
    } finally {
      conexao.release();
    }
  }

  async consumir(tokenHash: string, senhaHash: string): Promise<boolean> {
    const conexao = await pool.getConnection();
    try {
      await conexao.beginTransaction();
      const [linhas] = await conexao.execute<LinhaToken[]>(
        `SELECT user_id FROM PasswordResetToken
         WHERE token_hash = ? AND used_at IS NULL AND expires_at > UTC_TIMESTAMP()
         FOR UPDATE`,
        [tokenHash]
      );
      const linha = linhas[0];
      if (!linha) {
        await conexao.rollback();
        return false;
      }

      await conexao.execute("UPDATE Usuario SET senha = ? WHERE id = ?", [senhaHash, linha.user_id]);
      await conexao.execute(
        "UPDATE PasswordResetToken SET used_at = UTC_TIMESTAMP() WHERE user_id = ? AND used_at IS NULL",
        [linha.user_id]
      );
      await conexao.commit();
      return true;
    } catch (erro) {
      await conexao.rollback();
      throw erro;
    } finally {
      conexao.release();
    }
  }
}

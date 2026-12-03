import type { PoolConnection, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { pool } from "../database/connection.js";
import { User, type Perfil } from "../entities/user.js";
import { ErroDeValidacao } from "../errors.js";
import type { UsuarioRepository } from "./usuarioRepository.js";

interface LinhaUsuario extends RowDataPacket {
  id: number;
  id_setor: number | null;
  nome: string;
  telefone: string | null;
  email: string;
  senha: string;
  perfil: Perfil;
  cpf: string | null; // vem da tabela Tecnico (NULL para quem não é técnico)
}

// O LEFT JOIN traz o CPF dos técnicos; para os demais usuários ele vem NULL.
const SELECT_USUARIO = `
  SELECT u.id, u.id_setor, u.nome, u.telefone, u.email, u.senha, u.perfil, t.cpf
  FROM Usuario u
  LEFT JOIN Tecnico t ON t.id_usuario = u.id`;

export class UsuarioRepositoryMysql implements UsuarioRepository {
  async listar(): Promise<User[]> {
    const [linhas] = await pool.query<LinhaUsuario[]>(`${SELECT_USUARIO} ORDER BY u.nome`);
    return linhas.map((l) => this.paraEntidade(l));
  }

  async buscarPorEmail(email: string): Promise<User | undefined> {
    const [linhas] = await pool.execute<LinhaUsuario[]>(`${SELECT_USUARIO} WHERE u.email = ? LIMIT 1`, [email]);
    return linhas[0] && this.paraEntidade(linhas[0]);
  }

  async buscarPorId(id: number): Promise<User | undefined> {
    const [linhas] = await pool.execute<LinhaUsuario[]>(`${SELECT_USUARIO} WHERE u.id = ? LIMIT 1`, [id]);
    return linhas[0] && this.paraEntidade(linhas[0]);
  }

  async criar(usuario: User): Promise<User> {
    return this.emTransacao(async (conexao) => {
      const [resultado] = await conexao.execute<ResultSetHeader>(
        "INSERT INTO Usuario (id_setor, nome, telefone, email, senha, perfil) VALUES (?, ?, ?, ?, ?, ?)",
        [usuario.setorId, usuario.nome, usuario.telefone || null, usuario.email, usuario.senha ?? "", usuario.perfil]
      );
      usuario.id_user = resultado.insertId; // id gerado pelo AUTO_INCREMENT
      if (usuario.ehTecnico()) await this.gravarTecnico(conexao, usuario);
      return usuario;
    });
  }

  async atualizar(usuario: User): Promise<void> {
    await this.emTransacao(async (conexao) => {
      await conexao.execute(
        "UPDATE Usuario SET id_setor = ?, nome = ?, telefone = ?, email = ?, senha = ?, perfil = ? WHERE id = ?",
        [usuario.setorId, usuario.nome, usuario.telefone || null, usuario.email, usuario.senha ?? "", usuario.perfil, usuario.id_user]
      );
      // Virou técnico (ou continua): mantém a linha em Tecnico. Deixou de ser: remove.
      if (usuario.ehTecnico()) await this.gravarTecnico(conexao, usuario);
      else await this.removerTecnico(conexao, usuario.id_user);
    });
  }

  async excluir(id: number): Promise<void> {
    await this.emTransacao(async (conexao) => {
      await this.removerTecnico(conexao, id);
      await conexao.execute("DELETE FROM Usuario WHERE id = ?", [id]);
    });
  }

  // --- Técnico: o usuário com perfil "tecnico" tem uma linha na tabela Tecnico (ligada por id_usuario) ---

  private async gravarTecnico(conexao: PoolConnection, usuario: User): Promise<void> {
    const [existente] = await conexao.execute<RowDataPacket[]>("SELECT id FROM Tecnico WHERE id_usuario = ?", [usuario.id_user]);
    const telefone = usuario.telefone || null;

    if (existente.length > 0) {
      await conexao.execute("UPDATE Tecnico SET cpf = ?, nome = ?, telefone = ? WHERE id_usuario = ?", [usuario.cpf, usuario.nome, telefone, usuario.id_user]);
    } else {
      await conexao.execute("INSERT INTO Tecnico (cpf, nome, telefone, id_usuario) VALUES (?, ?, ?, ?)", [usuario.cpf, usuario.nome, telefone, usuario.id_user]);
    }
  }

  // Habilitacao é só a tabela de ligação técnico↔categoria: sai junto.
  // Se algum chamado ainda aponta para o técnico, o DELETE falha e a transação desfaz tudo.
  private async removerTecnico(conexao: PoolConnection, usuarioId: number): Promise<void> {
    await conexao.execute("DELETE FROM Habilitacao WHERE id_tecnico IN (SELECT id FROM Tecnico WHERE id_usuario = ?)", [usuarioId]);
    await conexao.execute("DELETE FROM Tecnico WHERE id_usuario = ?", [usuarioId]);
  }

  // Executa o trabalho numa transação: ou grava tudo (Usuario + Tecnico), ou nada.
  private async emTransacao<T>(trabalho: (conexao: PoolConnection) => Promise<T>): Promise<T> {
    const conexao = await pool.getConnection();
    try {
      await conexao.beginTransaction();
      const resultado = await trabalho(conexao);
      await conexao.commit();
      return resultado;
    } catch (erro) {
      await conexao.rollback();
      throw this.traduzirErro(erro);
    } finally {
      conexao.release();
    }
  }

  // Converte uma linha da tabela em objeto do domínio.
  private paraEntidade(l: LinhaUsuario): User {
    const usuario = new User(l.id, l.nome, l.telefone ?? "", l.email, l.senha, l.perfil, l.id_setor);
    usuario.cpf = l.cpf;
    return usuario;
  }

  // Erros de restrição do banco viram mensagens que o usuário entende (HTTP 400 em vez de 500).
  private traduzirErro(erro: unknown): unknown {
    const { code, sqlMessage = "" } = erro as { code?: string; sqlMessage?: string };

    if (code === "ER_DUP_ENTRY") {
      return new ErroDeValidacao(sqlMessage.includes("'cpf'") ? "Já existe um técnico com este CPF." : "Já existe um usuário com este e-mail.");
    }
    if (code === "ER_ROW_IS_REFERENCED_2") {
      return new ErroDeValidacao(
        sqlMessage.includes("REFERENCES `Tecnico`")
          ? "Este técnico está atribuído a chamados. Remova-o dos chamados antes de excluí-lo ou de mudar o perfil."
          : "Este usuário possui chamados ou andamentos registrados e não pode ser excluído."
      );
    }
    return erro;
  }
}
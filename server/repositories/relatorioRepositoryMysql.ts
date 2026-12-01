    import type { RowDataPacket } from "mysql2";
import { pool } from "../database/connection.js";
import type { Prioridade } from "../entities/chamado.js";
import type {
  LinhaContagem, LinhaTecnico, LinhaUsuario, PeriodoRelatorio, RelatorioGeral, ResumoRelatorio,
} from "../entities/relatorio.js";
import type { RelatorioRepository } from "./relatorioRepository.js";

// O MySQL devolve SUM/COUNT como texto (DECIMAL) e NULL quando não há linhas: padronizamos para número.
const num = (valor: unknown): number => Number(valor ?? 0);

// Contas repetidas nas consultas (c = Chamado).
const ATRASADO = "(c.situacao <> 'CONCLUIDO' AND c.prazo < NOW())";
const EM_ANDAMENTO = "c.situacao IN ('EM_ATENDIMENTO', 'AGUARDANDO_PECA')";

export class RelatorioRepositoryMysql implements RelatorioRepository {
  async gerar(periodo: PeriodoRelatorio): Promise<RelatorioGeral> {
    // `sql` entra como " AND ..." (no WHERE ou no ON de um LEFT JOIN) e `params` são os valores dos "?".
    const { sql, params } = this.filtroPeriodo(periodo);

    const [resumo, porPrioridade, porSetor, porCategoria, porTecnico, semTecnico, porUsuario] = await Promise.all([
      this.consultar(
        `SELECT COUNT(*) AS total,
                SUM(c.situacao = 'ABERTO') AS abertos,
                SUM(c.situacao = 'EM_ATENDIMENTO') AS emAtendimento,
                SUM(c.situacao = 'AGUARDANDO_PECA') AS aguardandoPeca,
                SUM(c.situacao = 'CONCLUIDO') AS concluidos,
                SUM(${ATRASADO}) AS atrasados,
                SUM(c.situacao = 'CONCLUIDO' AND c.data_conclusao <= c.prazo) AS concluidosNoPrazo,
                AVG(CASE WHEN c.situacao = 'CONCLUIDO' AND c.data_conclusao IS NOT NULL
                         THEN TIMESTAMPDIFF(MINUTE, c.data_abertura, c.data_conclusao) END) / 60 AS tempoMedio
           FROM Chamado c WHERE 1 = 1${sql}`, params),
      this.consultar(`SELECT c.prioridade, COUNT(*) AS total FROM Chamado c WHERE 1 = 1${sql} GROUP BY c.prioridade`, params),
      // LEFT JOIN: setores e categorias sem nenhum chamado no período aparecem com zero.
      this.consultar(
        `SELECT s.nome, COUNT(c.id) AS total, SUM(c.situacao <> 'CONCLUIDO') AS emAberto
           FROM Setor s LEFT JOIN Chamado c ON c.id_setor = s.id${sql}
          GROUP BY s.id, s.nome ORDER BY total DESC, s.nome`, params),
      this.consultar(
        `SELECT cat.nome, COUNT(c.id) AS total, SUM(c.situacao <> 'CONCLUIDO') AS emAberto
           FROM Categoria cat LEFT JOIN Chamado c ON c.id_categoria = cat.id${sql}
          GROUP BY cat.id, cat.nome ORDER BY total DESC, cat.nome`, params),
      this.consultar(
        `SELECT t.id, t.nome, COUNT(c.id) AS total, SUM(${EM_ANDAMENTO}) AS emAndamento,
                SUM(c.situacao = 'CONCLUIDO') AS concluidos, SUM(${ATRASADO}) AS atrasados
           FROM Tecnico t LEFT JOIN Chamado c ON c.id_tecnico = t.id${sql}
          GROUP BY t.id, t.nome ORDER BY total DESC, t.nome`, params),
      this.consultar(
        `SELECT COUNT(*) AS total, SUM(${EM_ANDAMENTO}) AS emAndamento,
                SUM(c.situacao = 'CONCLUIDO') AS concluidos, SUM(${ATRASADO}) AS atrasados
           FROM Chamado c WHERE c.id_tecnico IS NULL${sql}`, params),
      this.consultar(
        `SELECT u.id, u.nome, u.perfil, st.nome AS setor, COUNT(c.id) AS total,
                SUM(c.situacao <> 'CONCLUIDO') AS emAberto, SUM(c.situacao = 'CONCLUIDO') AS concluidos
           FROM Usuario u
           LEFT JOIN Setor st ON st.id = u.id_setor
           LEFT JOIN Chamado c ON c.id_usuario = u.id${sql}
          GROUP BY u.id, u.nome, u.perfil, st.nome ORDER BY total DESC, u.nome`, params),
    ]);

    const r = resumo[0];
    const resumoFinal: ResumoRelatorio = {
      total: num(r.total),
      abertos: num(r.abertos),
      emAtendimento: num(r.emAtendimento),
      aguardandoPeca: num(r.aguardandoPeca),
      concluidos: num(r.concluidos),
      atrasados: num(r.atrasados),
      concluidosNoPrazo: num(r.concluidosNoPrazo),
      tempoMedioConclusaoHoras: r.tempoMedio === null ? null : Math.round(Number(r.tempoMedio) * 10) / 10,
    };

    const prioridades: Record<Prioridade, number> = { URGENTE: 0, ALTA: 0, MEDIA: 0, BAIXA: 0 };
    for (const linha of porPrioridade) {
      if (linha.prioridade in prioridades) prioridades[linha.prioridade as Prioridade] = num(linha.total);
    }

    const contagem = (linha: RowDataPacket): LinhaContagem => ({
      nome: linha.nome, total: num(linha.total), emAberto: num(linha.emAberto),
    });

    const tecnicos: LinhaTecnico[] = porTecnico.map((l) => ({
      id: l.id, nome: l.nome, total: num(l.total), emAndamento: num(l.emAndamento),
      concluidos: num(l.concluidos), atrasados: num(l.atrasados),
    }));
    // Chamados sem técnico viram uma linha à parte, só quando existem.
    const s = semTecnico[0];
    if (num(s.total) > 0) {
      tecnicos.push({
        id: null, nome: "Sem técnico", total: num(s.total), emAndamento: num(s.emAndamento),
        concluidos: num(s.concluidos), atrasados: num(s.atrasados),
      });
    }

    const usuarios: LinhaUsuario[] = porUsuario.map((l) => ({
      id: l.id, nome: l.nome, perfil: l.perfil, setor: l.setor ?? null,
      total: num(l.total), emAberto: num(l.emAberto), concluidos: num(l.concluidos),
    }));

    return {
      periodo,
      resumo: resumoFinal,
      porPrioridade: prioridades,
      porSetor: porSetor.map(contagem),
      porCategoria: porCategoria.map(contagem),
      porTecnico: tecnicos,
      porUsuario: usuarios,
    };
  }

  private async consultar(sql: string, params: string[]): Promise<RowDataPacket[]> {
    const [linhas] = await pool.execute<RowDataPacket[]>(sql, params);
    return linhas;
  }

  // O período filtra pela data de abertura; o dia final entra inteiro (até 23:59:59).
  private filtroPeriodo(periodo: PeriodoRelatorio): { sql: string; params: string[] } {
    let sql = "";
    const params: string[] = [];
    if (periodo.de) {
      sql += " AND c.data_abertura >= ?";
      params.push(periodo.de);
    }
    if (periodo.ate) {
      sql += " AND c.data_abertura < DATE_ADD(?, INTERVAL 1 DAY)";
      params.push(periodo.ate);
    }
    return { sql, params };
  }
}
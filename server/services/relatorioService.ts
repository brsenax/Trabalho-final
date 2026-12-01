import type { RelatorioGeral } from "../entities/relatorio.js";
import { ErroDeValidacao } from "../errors.js";
import type { RelatorioRepository } from "../repositories/relatorioRepository.js";

export class RelatorioService {
  constructor(private repository: RelatorioRepository) {}

  /** `de` e `ate` são datas "AAAA-MM-DD" (opcionais). Sem elas, o relatório cobre todo o período. */
  gerar(de?: string, ate?: string): Promise<RelatorioGeral> {
    const periodo = { de: this.lerData(de, "inicial"), ate: this.lerData(ate, "final") };

    // Datas no formato AAAA-MM-DD podem ser comparadas como texto.
    if (periodo.de && periodo.ate && periodo.de > periodo.ate) {
      throw new ErroDeValidacao("A data inicial não pode ser depois da data final.");
    }
    return this.repository.gerar(periodo);
  }

  private lerData(valor: string | undefined, nome: string): string | null {
    if (valor === undefined || valor === "") return null;

    // Confere o formato E se a data existe de verdade (2026-02-30 e 2026-13-01 não existem).
    const data = new Date(`${valor}T00:00:00Z`);
    const valida = /^\d{4}-\d{2}-\d{2}$/.test(valor) && !Number.isNaN(data.getTime()) && data.toISOString().slice(0, 10) === valor;
    if (!valida) throw new ErroDeValidacao(`Data ${nome} inválida. Use o formato AAAA-MM-DD.`);
    return valor;
  }
}
import type { PeriodoRelatorio, RelatorioGeral } from "../entities/relatorio.js";

export interface RelatorioRepository {
  gerar(periodo: PeriodoRelatorio): Promise<RelatorioGeral>;
}
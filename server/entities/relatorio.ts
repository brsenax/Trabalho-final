import type { Prioridade } from "./chamado.js";
import type { Perfil } from "./user.js";

/** Período do relatório, pela data de abertura do chamado. Datas "AAAA-MM-DD"; null = sem limite. */
export interface PeriodoRelatorio {
  de: string | null;
  ate: string | null;
}

export interface ResumoRelatorio {
  total: number;
  abertos: number;
  emAtendimento: number;
  aguardandoPeca: number;
  concluidos: number;
  atrasados: number;                      
  concluidosNoPrazo: number;               
  tempoMedioConclusaoHoras: number | null; //null = nenhum chamado concluído com data de conclusão
}

export interface LinhaContagem {
  nome: string;
  total: number;
  emAberto: number; //total - concluídos
}

export interface LinhaTecnico {
  id: number | null;
  nome: string;
  total: number;
  emAndamento: number; //em atendimento ou aguardando peça
  concluidos: number;
  atrasados: number;
}

export interface LinhaUsuario {
  id: number;
  nome: string;
  perfil: Perfil;
  setor: string | null;
  total: number;
  emAberto: number;
  concluidos: number;
}

export interface RelatorioGeral {
  periodo: PeriodoRelatorio;
  resumo: ResumoRelatorio;
  porPrioridade: Record<Prioridade, number>;
  porSetor: LinhaContagem[];
  porCategoria: LinhaContagem[];
  porTecnico: LinhaTecnico[];
  porUsuario: LinhaUsuario[];
}
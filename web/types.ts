// Formato dos dados que a API devolve (o frontend não importa nada do servidor).
// Os valores de Prioridade e StatusChamado são os mesmos ENUMs do banco.
export type Prioridade = "BAIXA" | "MEDIA" | "ALTA" | "URGENTE";
export type StatusChamado = "ABERTO" | "EM_ATENDIMENTO" | "AGUARDANDO_PECA" | "CONCLUIDO";
export type Perfil = "admin" | "usuario" | "tecnico";

export interface Usuario {
  id_user: number;
  perfil: Perfil;
  nome: string;
  email: string;
  telefone: string;
}

/** Usuário como o administrador o vê na tela de gerenciamento (a senha nunca vem da API). */
export interface UsuarioGerenciado {
  id_user: number;
  nome: string;
  email: string;
  telefone: string;
  perfil: Perfil;
  setorId: number | null;
  cpf: string | null; //so para tecnicos
}

export interface Chamado {
  id: number;
  titulo: string;
  descricao: string;
  prioridade: Prioridade;
  status: StatusChamado;
  data_abertura: string; // ISO 8601
  prazo: string;         // ISO 8601
  usuarioId: number;
  setorId: number;
  categoriaId: number;
  tecnicoId: number | null;
  setor: string;         // nome do setor
  categoria: string;     // nome da categoria
  solicitante: string;   // nome de quem abriu
  tecnico: string | null; // nome do técnico responsável (null = sem técnico ainda)
}

export interface Tecnico {
  id: number;
  nome: string;
  telefone: string | null;
}

export interface OpcaoLista {
  id: number;
  nome: string;
}

export interface ResumoChamados {
  total: number;
  abertos: number;
  emAtendimento: number;
  aguardandoPeca: number;
  concluidos: number;
  porPrioridade: Record<Prioridade, number>;
}

// --- Relatório geral do administrador (GET /api/admin/relatorios) ---

export interface PeriodoRelatorio {
  de: string | null;   // "AAAA-MM-DD"; null = sem limite
  ate: string | null;
}

export interface LinhaContagem {
  nome: string;
  total: number;
  emAberto: number;
}

export interface LinhaTecnico {
  id: number | null;   // null = a linha "Sem técnico"
  nome: string;
  total: number;
  emAndamento: number;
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
  resumo: {
    total: number;
    abertos: number;
    emAtendimento: number;
    aguardandoPeca: number;
    concluidos: number;
    atrasados: number;
    concluidosNoPrazo: number;
    tempoMedioConclusaoHoras: number | null;
  };
  porPrioridade: Record<Prioridade, number>;
  porSetor: LinhaContagem[];
  porCategoria: LinhaContagem[];
  porTecnico: LinhaTecnico[];
  porUsuario: LinhaUsuario[];
}
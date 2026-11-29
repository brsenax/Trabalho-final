import type { Chamado, ChamadoDetalhado, StatusChamado } from "../entities/chamado.js";

/**
 * Contrato de persistência dos chamados. Toda operação é assíncrona (Promise)
 * porque o banco responde depois; o Service usa `await`.
 */
export interface ChamadoRepository {
  /** Grava o chamado e devolve a entidade com o `id` gerado pelo banco. */
  salvar(chamado: Chamado): Promise<Chamado>;
    /** Atualiza título, descrição, prioridade, setor, categoria e prazo (o status não muda por aqui). */
  atualizar(chamado: Chamado): Promise<void>;
  excluir(id: number): Promise<void>;
  /** Define (ou remove, com null) o técnico responsável. */
  atribuirTecnico(id: number, tecnicoId: number | null): Promise<void>;
  /** Muda o status e registra o andamento (os dois juntos, ou nenhum). */
  alterarStatus(id: number, status: StatusChamado, responsavelId: number, comentario: string): Promise<void>;
  listar(): Promise<ChamadoDetalhado[]>;
  listarPorUsuario(usuarioId: number): Promise<ChamadoDetalhado[]>;
  buscarPorId(id: number): Promise<ChamadoDetalhado | undefined>;
}
import { requisicao } from "./http";
import type { Chamado, Prioridade, ResumoChamados, StatusChamado } from "../types";

// Somente administrador
export const atribuirTecnico = (id: number, tecnicoId: number | null) =>
  requisicao<{ mensagem: string }>(`/chamados/${id}/tecnico`, { metodo: "PATCH", corpo: { tecnicoId } });

export const alterarStatus = (id: number, status: StatusChamado, comentario: string) =>
  requisicao<{ mensagem: string }>(`/chamados/${id}/status`, { metodo: "PATCH", corpo: { status, comentario } });

// Usuário comum: só os próprios dados
export const listarMeusChamados = () => requisicao<Chamado[]>("/chamados/meus");
export const obterMeuResumo = () => requisicao<ResumoChamados>("/chamados/meus/resumo");

// Administrador: todos os dados
export const listarTodosChamados = () => requisicao<Chamado[]>("/chamados");
export const obterResumoGeral = () => requisicao<ResumoChamados>("/chamados/resumo");

export interface DadosNovoChamado {
  titulo: string;
  descricao: string;
  setorId: number;
  categoriaId: number;
  prioridade: Prioridade;
}

export function criarChamado(dados: DadosNovoChamado) {
  return requisicao<{ mensagem: string }>("/chamados", { metodo: "POST", corpo: dados });
}

export const atualizarChamado = (id: number, dados: DadosNovoChamado) =>
  requisicao<{ mensagem: string }>(`/chamados/${id}`, { metodo: "PUT", corpo: dados });

export const excluirChamado = (id: number) =>
  requisicao<{ mensagem: string }>(`/chamados/${id}`, { metodo: "DELETE" });
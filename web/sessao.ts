import type { Usuario } from "./types";

export interface Sessao {
  usuario: Usuario;
}

let sessaoAtual: Sessao | null = null;

export function obterSessao(): Sessao | null {
  return sessaoAtual;
}

export function salvarSessao(sessao: Sessao): void {
  sessaoAtual = sessao;
}

export function limparSessao(): void {
  sessaoAtual = null;
}

import type { Usuario } from "./types";

// O token de login NÃO fica mais aqui: ele vive num cookie httpOnly que o navegador envia sozinho
// e que o JavaScript não consegue ler. Em memória guardamos só os dados do usuário (para desenhar as telas).
// Ao recarregar a página, main.ts pergunta ao servidor quem está logado (GET /api/usuarios/eu).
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

/** Versões antigas guardavam o token no localStorage; apaga o que sobrou para não ficar um token esquecido lá. */
export function descartarSessaoAntiga(): void {
  try {
    localStorage.removeItem("sessao");
  } catch {
    // localStorage indisponível: nada a limpar
  }
}

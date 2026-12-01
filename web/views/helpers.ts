import type { Chamado } from "../types";
import { ROTULO_PRIORIDADE, ROTULO_STATUS } from "../rotulos";

/** Escapa texto digitado pelo usuário antes de colocar em innerHTML (evita XSS). */
export function esc(texto: string | number): string {
  return String(texto)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export const numeroChamado = (id: number): string => `#${String(id).padStart(4, "0")}`;

/** Mensagem de sucesso/erro mostrada no topo da tela depois de uma ação. */
export interface Aviso {
  texto: string;
  ok: boolean;
}

export function htmlAviso(aviso?: Aviso): string {
  return aviso ? `<div class="aviso ${aviso.ok ? "ok" : "erro"}">${esc(aviso.texto)}</div>` : "";
}

export function formatarData(iso: string): string {
  return new Date(iso).toLocaleDateString("pt-BR");
}

export function formatarDataHora(iso: string): string {
  return new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

export function mostrarErro(elemento: HTMLElement, erro: unknown): void {
  elemento.innerHTML = `<p style="color:#dc2626">${esc(erro instanceof Error ? erro.message : "Erro inesperado.")}</p>`;
}

export function tabelaChamados(
  chamados: Chamado[],
  mostrarSolicitante = false,
  comAcoes = false,       // Editar/Excluir (dono do chamado)
  acoesAdmin = false,      // Gerenciar (administrador)
  mensagemVazia = "Nenhum chamado cadastrado ainda."
): string {
  const colunas = 8 + (mostrarSolicitante ? 1 : 0) + (comAcoes || acoesAdmin ? 1 : 0);
  const linhas = chamados.length === 0
    ? `<tr><td colspan="${colunas}" style="text-align:center;color:#64748b;padding:20px;">${mensagemVazia}</td></tr>`
    : chamados.map((c) => `
        <tr>
          <td>${numeroChamado(c.id)}</td>
          <td>${esc(c.titulo)}</td>
          ${mostrarSolicitante ? `<td>${esc(c.solicitante)}</td>` : ""}
          <td>${esc(c.setor)}</td>
          <td>${c.tecnico ? esc(c.tecnico) : "-"}</td>
          <td>${ROTULO_PRIORIDADE[c.prioridade]}</td>
          <td>${ROTULO_STATUS[c.status]}</td>
          <td>${formatarData(c.data_abertura)}</td>
          <td>${formatarDataHora(c.prazo)}</td>
          ${comAcoes ? `<td>${botoesDoChamado(c)}</td>` : ""}
          ${acoesAdmin ? `<td><button class="btn-tabela" data-acao="gerenciar" data-id="${c.id}">Gerenciar</button></td>` : ""}
        </tr>`).join("");

    return `
    <div class="tabela-rolagem"><table class="tabela">
      <thead><tr><th>Nº</th><th>Título</th>${mostrarSolicitante ? "<th>Solicitante</th>" : ""}<th>Setor</th><th>Técnico</th><th>Prioridade</th><th>Status</th><th>Abertura</th><th>Prazo</th>${comAcoes || acoesAdmin ? "<th>Ações</th>" : ""}</tr></thead>
      <tbody>${linhas}</tbody>
    </table></div>`;
}

// Só chamados Abertos podem ser editados/excluídos (o servidor também confere essa regra).
function botoesDoChamado(c: Chamado): string {
  if (c.status !== "ABERTO") return "-";
  return `
    <div class="acoes-linha">
      <button class="btn-tabela" data-acao="editar" data-id="${c.id}">Editar</button>
      <button class="btn-tabela perigo" data-acao="excluir" data-id="${c.id}">Excluir</button>
    </div>`;
}
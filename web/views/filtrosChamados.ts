import { ROTULO_PRIORIDADE, ROTULO_STATUS } from "../rotulos";
import { esc, numeroChamado } from "./helpers";
import type { Chamado } from "../types";

/** O que o usuário escolheu na barra de filtros. Texto vazio = "todos". */
export interface FiltroChamados {
  texto: string;
  status: string;
  prioridade: string;
  setor: string;    // id do setor
  tecnico: string;  // id do técnico, ou "sem" = chamados sem técnico
  prazo: string;    // "atrasados" = prazo vencido e ainda não concluído
}

export const MENSAGEM_SEM_RESULTADO = "Nenhum chamado encontrado com esses filtros.";

export const filtroVazio = (): FiltroChamados => ({ texto: "", status: "", prioridade: "", setor: "", tecnico: "", prazo: "" });
export const filtroAtivo = (f: FiltroChamados): boolean => Object.values(f).some((valor) => valor !== "");
export const limparFiltro = (f: FiltroChamados): void => void Object.assign(f, filtroVazio());

// Ignora maiúsculas e acentos: "informatica" encontra "Informática".
const normalizar = (texto: string) =>
  texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

const estaAtrasado = (c: Chamado) => c.status !== "CONCLUIDO" && new Date(c.prazo).getTime() < Date.now();

export function filtrarChamados(chamados: Chamado[], f: FiltroChamados): Chamado[] {
  const busca = normalizar(f.texto).replace(/^#/, ""); // "#0005", "0005" e "5" acham o chamado nº 5

  return chamados.filter((c) => {
    if (f.status && c.status !== f.status) return false;
    if (f.prioridade && c.prioridade !== f.prioridade) return false;
    if (f.setor && c.setorId !== Number(f.setor)) return false;
    if (f.tecnico === "sem" && c.tecnicoId !== null) return false;
    if (f.tecnico !== "" && f.tecnico !== "sem" && c.tecnicoId !== Number(f.tecnico)) return false;
    if (f.prazo === "atrasados" && !estaAtrasado(c)) return false;
    if (!busca) return true;

    return normalizar(
      `${numeroChamado(c.id)} ${c.titulo} ${c.descricao} ${c.solicitante} ${c.setor} ${c.categoria} ${c.tecnico ?? ""}`
    ).includes(busca);
  });
}

const opcao = (valor: string, texto: string, atual: string) =>
  `<option value="${esc(valor)}" ${valor === atual ? "selected" : ""}>${esc(texto)}</option>`;

// Setores e técnicos do filtro vêm dos próprios chamados carregados (sem chamar a API de novo).
const unicos = (pares: [number, string][]) =>
  [...new Map(pares).entries()].sort((a, b) => a[1].localeCompare(b[1], "pt-BR"));

export function barraFiltrosChamados(chamados: Chamado[], f: FiltroChamados): string {
  const setores = unicos(chamados.map((c): [number, string] => [c.setorId, c.setor]));
  const tecnicos = unicos(
    chamados.filter((c) => c.tecnicoId !== null).map((c): [number, string] => [c.tecnicoId!, c.tecnico ?? ""])
  );

  return `
    <div class="filtros">
      <div class="form-group filtro-busca">
        <label for="f-busca">Buscar</label>
        <input type="search" id="f-busca" placeholder="Nº, título, descrição, solicitante..." autocomplete="off" value="${esc(f.texto)}" />
      </div>
      <div class="form-group">
        <label for="f-status">Status</label>
        <select id="f-status">
          <option value="">Todos</option>
          ${Object.entries(ROTULO_STATUS).map(([valor, texto]) => opcao(valor, texto, f.status)).join("")}
        </select>
      </div>
      <div class="form-group">
        <label for="f-prioridade">Prioridade</label>
        <select id="f-prioridade">
          <option value="">Todas</option>
          ${Object.entries(ROTULO_PRIORIDADE).map(([valor, texto]) => opcao(valor, texto, f.prioridade)).join("")}
        </select>
      </div>
      <div class="form-group">
        <label for="f-setor">Setor</label>
        <select id="f-setor">
          <option value="">Todos</option>
          ${setores.map(([id, nome]) => opcao(String(id), nome, f.setor)).join("")}
        </select>
      </div>
      <div class="form-group">
        <label for="f-tecnico">Técnico</label>
        <select id="f-tecnico">
          <option value="">Todos</option>
          ${opcao("sem", "Sem técnico", f.tecnico)}
          ${tecnicos.map(([id, nome]) => opcao(String(id), nome, f.tecnico)).join("")}
        </select>
      </div>
      <div class="form-group">
        <label for="f-prazo">Prazo</label>
        <select id="f-prazo">
          <option value="">Todos</option>
          ${opcao("atrasados", "Atrasados", f.prazo)}
        </select>
      </div>
      <div class="filtros-resumo">
        <span id="contador"></span>
        <button type="button" class="btn-secundario" id="f-limpar">Limpar filtros</button>
      </div>
    </div>`;
}

/** Atualiza o "Mostrando X de Y" e mostra/esconde o botão Limpar. */
export function atualizarResumo(pagina: HTMLElement, total: number, visiveis: number, f: FiltroChamados): void {
  pagina.querySelector("#contador")!.textContent = `Mostrando ${visiveis} de ${total}`;
  pagina.querySelector<HTMLElement>("#f-limpar")!.style.display = filtroAtivo(f) ? "" : "none";
}

/** Liga os campos da barra ao objeto `f`; `aoFiltrar` redesenha a lista. */
export function ativarFiltros(pagina: HTMLElement, f: FiltroChamados, aoFiltrar: () => void): void {
  const campos: Record<keyof FiltroChamados, string> = {
    texto: "#f-busca", status: "#f-status", prioridade: "#f-prioridade", setor: "#f-setor", tecnico: "#f-tecnico", prazo: "#f-prazo",
  };
  const elementos = Object.entries(campos).map(([chave, seletor]) => ({
    chave: chave as keyof FiltroChamados,
    elemento: pagina.querySelector<HTMLInputElement | HTMLSelectElement>(seletor)!,
  }));

  for (const { chave, elemento } of elementos) {
    elemento.addEventListener(elemento instanceof HTMLInputElement ? "input" : "change", () => {
      f[chave] = elemento.value;
      aoFiltrar();
    });
  }

  pagina.querySelector("#f-limpar")!.addEventListener("click", () => {
    limparFiltro(f);
    for (const { elemento } of elementos) elemento.value = "";
    aoFiltrar();
  });
}
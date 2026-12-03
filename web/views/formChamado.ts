import { ROTULO_PRIORIDADE } from "../rotulos";
import { esc } from "./helpers";
import type { DadosNovoChamado } from "../clients/chamadoApi";
import type { Chamado, OpcaoLista, Prioridade } from "../types";

const opcoes = (lista: OpcaoLista[], selecionado?: number) =>
  lista.map((o) => `<option value="${o.id}" ${o.id === selecionado ? "selected" : ""}>${esc(o.nome)}</option>`).join("");

/** Campos do formulário de chamado. Serve para criar (sem `chamado`) e para editar (com `chamado`). */
export function camposChamado(setores: OpcaoLista[], categorias: OpcaoLista[], chamado?: Chamado): string {
  const prioridadeAtual = chamado?.prioridade ?? "MEDIA";

  return `
    <div class="form-group">
      <label for="titulo">Título</label>
      <input type="text" id="titulo" maxlength="120" placeholder="Ex: Computador não liga"
             value="${esc(chamado?.titulo ?? "")}" required />
    </div>
    <div class="form-group">
      <label for="descricao">Descrição do problema</label>
      <textarea id="descricao" rows="4" placeholder="Descreva o que está acontecendo" required>${esc(chamado?.descricao ?? "")}</textarea>
    </div>
    <div class="form-group">
      <label for="setor">Setor</label>
      <select id="setor" required><option value="">Selecione...</option>${opcoes(setores, chamado?.setorId)}</select>
    </div>
    <div class="form-group">
      <label for="categoria">Categoria</label>
      <select id="categoria" required><option value="">Selecione...</option>${opcoes(categorias, chamado?.categoriaId)}</select>
    </div>
    <div class="form-group">
      <label for="prioridade">Prioridade</label>
      <select id="prioridade">
        ${(Object.keys(ROTULO_PRIORIDADE) as Prioridade[])
          .map((p) => `<option value="${p}" ${p === prioridadeAtual ? "selected" : ""}>${ROTULO_PRIORIDADE[p]}</option>`).join("")}
      </select>
    </div>`;
}

/** Lê os campos acima (dentro de `raiz`) e devolve o objeto que a API espera. */
export function lerCamposChamado(raiz: ParentNode): DadosNovoChamado {
  const valor = (id: string) => raiz.querySelector<HTMLInputElement>(`#${id}`)!.value;

  return {
    titulo: valor("titulo"),
    descricao: valor("descricao"),
    setorId: Number(valor("setor")),
    categoriaId: Number(valor("categoria")),
    prioridade: valor("prioridade") as Prioridade,
  };
}
import { criarChamado } from "../clients/chamadoApi";
import { listarCategorias, listarSetores } from "../clients/catalogoApi";
import { camposChamado, lerCamposChamado } from "./formChamado";
import { mostrarErro } from "./helpers";
import type { OpcaoLista } from "../types";

export async function renderAbrirChamado(pagina: HTMLElement): Promise<void> {
  pagina.innerHTML = `<p>Carregando...</p>`;

  // Setores e categorias vêm do banco, para o formulário nunca ter uma opção que não existe.
  let setores: OpcaoLista[], categorias: OpcaoLista[];
  try {
    [setores, categorias] = await Promise.all([listarSetores(), listarCategorias()]);
  } catch (erro) {
    return mostrarErro(pagina, erro);
  }

  pagina.innerHTML = `
    <h1>Abrir Chamado</h1>
    <p class="descricao">Preencha os dados abaixo para registrar uma nova solicitação de manutenção.</p>

    <div class="login-card" style="max-width:600px;margin:0;">
      <form id="form-chamado">
        ${camposChamado(setores, categorias)}
        <button type="submit" class="btn-primary">Cadastrar Chamado</button>
      </form>
      <p id="mensagem-feedback" style="display:none;margin-top:15px;"></p>
    </div>`;

  const form = pagina.querySelector<HTMLFormElement>("#form-chamado")!;
  const feedback = pagina.querySelector<HTMLElement>("#mensagem-feedback")!;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    try {
      // O frontend só envia os dados; quem valida, calcula o prazo e grava é o servidor.
      const { mensagem } = await criarChamado(lerCamposChamado(form));
      feedback.style.color = "#16a34a";
      feedback.textContent = mensagem;
      form.reset();
    } catch (erro) {
      feedback.style.color = "#dc2626";
      feedback.textContent = erro instanceof Error ? erro.message : "Erro ao cadastrar chamado.";
    }

    feedback.style.display = "block";
    setTimeout(() => (feedback.style.display = "none"), 3000);
  });
}
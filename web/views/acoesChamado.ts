import { atualizarChamado, excluirChamado } from "../clients/chamadoApi";
import { listarCategorias, listarSetores } from "../clients/catalogoApi";
import { camposChamado, lerCamposChamado } from "./formChamado";
import { numeroChamado, type Aviso } from "./helpers";
import type { Chamado } from "../types";

const mensagemDe = (erro: unknown, padrao: string) => (erro instanceof Error ? erro.message : padrao);

/**
 * Liga os botões Editar/Excluir de uma tabela de chamados.
 * `aoMudar` é chamado depois de cada ação (a tela recarrega os dados e mostra o aviso).
 */
export function ativarAcoesChamado(
  pagina: HTMLElement,
  chamados: Chamado[],
  aoMudar: (aviso: Aviso) => void | Promise<void>
): void {
  // Um único ouvinte para todos os botões da tabela (event delegation).
  pagina.querySelector("#lista-chamados, .tabela tbody")?.addEventListener("click", (e) => {
    const botao = (e.target as HTMLElement).closest<HTMLButtonElement>("button[data-acao]");
    const chamado = chamados.find((c) => c.id === Number(botao?.dataset.id));
    if (!botao || !chamado) return;

    void (botao.dataset.acao === "editar" ? editar(chamado) : excluir(chamado));
  });

  async function excluir(chamado: Chamado): Promise<void> {
    const confirmou = window.confirm(
      `Excluir o chamado ${numeroChamado(chamado.id)} "${chamado.titulo}"? Esta ação não pode ser desfeita.`
    );
    if (!confirmou) return;

    try {
      const { mensagem } = await excluirChamado(chamado.id);
      await aoMudar({ texto: mensagem, ok: true });
    } catch (erro) {
      await aoMudar({ texto: mensagemDe(erro, "Erro ao excluir chamado."), ok: false });
    }
  }

  async function editar(chamado: Chamado): Promise<void> {
    let setores, categorias;
    try {
      [setores, categorias] = await Promise.all([listarSetores(), listarCategorias()]);
    } catch (erro) {
      await aoMudar({ texto: mensagemDe(erro, "Erro ao carregar o formulário."), ok: false });
      return;
    }

    // <dialog> é a janela modal nativa do navegador (fundo escurecido, Esc fecha).
    const dialogo = document.createElement("dialog");
    dialogo.className = "dialogo";
    dialogo.innerHTML = `
      <h2 class="secao-titulo" style="margin-top:0;">Editar chamado ${numeroChamado(chamado.id)}</h2>
      <form>
        ${camposChamado(setores, categorias, chamado)}
        <div class="form-botoes">
          <button type="submit" class="btn-primary">Salvar alterações</button>
          <button type="button" class="btn-secundario" data-fechar>Cancelar</button>
        </div>
      </form>
      <p class="erro-dialogo" style="color:#dc2626;margin-top:12px;"></p>`;
    pagina.appendChild(dialogo);

    dialogo.addEventListener("close", () => dialogo.remove());
    dialogo.querySelector("[data-fechar]")!.addEventListener("click", () => dialogo.close());

    dialogo.querySelector("form")!.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const { mensagem } = await atualizarChamado(chamado.id, lerCamposChamado(dialogo));
        dialogo.close();
        await aoMudar({ texto: mensagem, ok: true });
      } catch (erro) {
        // Mantém a janela aberta com o que foi digitado e mostra o motivo.
        dialogo.querySelector(".erro-dialogo")!.textContent = mensagemDe(erro, "Erro ao salvar chamado.");
      }
    });

    dialogo.showModal();
  }
}
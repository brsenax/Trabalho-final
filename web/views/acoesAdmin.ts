import { alterarStatus, atribuirTecnico } from "../clients/chamadoApi";
import { listarTecnicos } from "../clients/tecnicoApi";
import { ROTULO_STATUS } from "../rotulos";
import { esc, numeroChamado, type Aviso } from "./helpers";
import type { Chamado, StatusChamado } from "../types";

const mensagemDe = (erro: unknown, padrao: string) => (erro instanceof Error ? erro.message : padrao);

/**
 * Liga o botão "Gerenciar" da tabela do administrador: abre uma janela para
 * escolher o técnico responsável e mudar o status (com um comentário opcional).
 */
export function ativarAcoesAdmin(
  pagina: HTMLElement,
  chamados: Chamado[],
  aoMudar: (aviso: Aviso) => void | Promise<void>
): void {
  pagina.querySelector("#lista-chamados, .tabela tbody")?.addEventListener("click", async (e) => {
    const botao = (e.target as HTMLElement).closest<HTMLButtonElement>("button[data-acao='gerenciar']");
    const chamado = chamados.find((c) => c.id === Number(botao?.dataset.id));
    if (!botao || !chamado) return;

    let tecnicos;
    try {
      tecnicos = await listarTecnicos();
    } catch (erro) {
      return void (await aoMudar({ texto: mensagemDe(erro, "Erro ao carregar os técnicos."), ok: false }));
    }

    const dialogo = document.createElement("dialog");
    dialogo.className = "dialogo";
    dialogo.innerHTML = `
      <h2 class="secao-titulo" style="margin-top:0;">Gerenciar chamado ${numeroChamado(chamado.id)}</h2>
      <p class="descricao">${esc(chamado.titulo)} &middot; solicitado por ${esc(chamado.solicitante)}</p>
      <form>
        <div class="form-group">
          <label for="g-tecnico">Técnico responsável</label>
          <select id="g-tecnico">
            <option value="">Sem técnico</option>
            ${tecnicos.map((t) => `<option value="${t.id}" ${t.id === chamado.tecnicoId ? "selected" : ""}>${esc(t.nome)}</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label for="g-status">Status</label>
          <select id="g-status">
            ${(Object.keys(ROTULO_STATUS) as StatusChamado[])
              .map((s) => `<option value="${s}" ${s === chamado.status ? "selected" : ""}>${ROTULO_STATUS[s]}</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label for="g-comentario">Comentário do andamento (opcional)</label>
          <textarea id="g-comentario" rows="3" placeholder="Ex: Peça pedida ao fornecedor"></textarea>
        </div>
        <div class="form-botoes">
          <button type="submit" class="btn-primary">Salvar</button>
          <button type="button" class="btn-secundario" data-fechar>Cancelar</button>
        </div>
      </form>
      <p class="erro-dialogo" style="color:#dc2626;margin-top:12px;"></p>`;
    pagina.appendChild(dialogo);

    dialogo.addEventListener("close", () => dialogo.remove());
    dialogo.querySelector("[data-fechar]")!.addEventListener("click", () => dialogo.close());

    dialogo.querySelector("form")!.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const campo = (id: string) => dialogo.querySelector<HTMLInputElement>(`#${id}`)!.value;
      const novoTecnico = campo("g-tecnico") === "" ? null : Number(campo("g-tecnico"));
      const novoStatus = campo("g-status") as StatusChamado;
      const mudouTecnico = novoTecnico !== chamado.tecnicoId;
      const mudouStatus = novoStatus !== chamado.status;
      const erroNaJanela = dialogo.querySelector(".erro-dialogo")!;

      if (!mudouTecnico && !mudouStatus) {
        erroNaJanela.textContent = "Nenhuma alteração para salvar.";
        return;
      }

      // O técnico vem primeiro: o servidor só deixa iniciar o atendimento se já houver um.
      let tecnicoSalvo = false;
      try {
        if (mudouTecnico) {
          await atribuirTecnico(chamado.id, novoTecnico);
          tecnicoSalvo = true;
        }
        if (mudouStatus) await alterarStatus(chamado.id, novoStatus, campo("g-comentario"));
      } catch (erro) {
        const motivo = mensagemDe(erro, "Erro ao salvar.");
        if (!tecnicoSalvo) {
          erroNaJanela.textContent = motivo; // nada foi salvo: mantém a janela aberta
          return;
        }
        dialogo.close();
        return void (await aoMudar({ texto: `Técnico atualizado, mas o status não mudou: ${motivo}`, ok: false }));
      }

      dialogo.close();
      await aoMudar({ texto: "Chamado atualizado com sucesso!", ok: true });
    });

    dialogo.showModal();
  });
}
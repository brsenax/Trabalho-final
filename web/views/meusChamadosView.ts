import { listarMeusChamados } from "../clients/chamadoApi";
import { ativarAcoesChamado } from "./acoesChamado";
import {
  ativarFiltros, atualizarResumo, barraFiltrosChamados, filtrarChamados, filtroAtivo, filtroVazio, limparFiltro,
  MENSAGEM_SEM_RESULTADO,
} from "./filtrosChamados";
import { htmlAviso, mostrarErro, tabelaChamados, type Aviso } from "./helpers";

// Fica fora da função para sobreviver ao redesenho que acontece depois de editar/excluir um chamado.
const filtro = filtroVazio();

export async function renderMeusChamados(pagina: HTMLElement, aviso?: Aviso): Promise<void> {
  if (!aviso) {
    limparFiltro(filtro); // ao entrar na tela os filtros começam limpos; depois de uma ação, continuam
    pagina.innerHTML = `<p>Carregando...</p>`;
  }

  try {
    const chamados = await listarMeusChamados();

    pagina.innerHTML = `
      <h1>Meus Chamados</h1>
      <p class="descricao">Solicitações abertas por você. Chamados com status Aberto podem ser editados ou excluídos.</p>
      ${htmlAviso(aviso)}
      ${barraFiltrosChamados(chamados, filtro)}
      <div id="lista-chamados"></div>`;

    // Redesenha só a lista: assim o campo de busca não perde o foco enquanto se digita.
    const desenharLista = () => {
      const visiveis = filtrarChamados(chamados, filtro);
      pagina.querySelector("#lista-chamados")!.innerHTML =
        tabelaChamados(visiveis, false, true, false, filtroAtivo(filtro) ? MENSAGEM_SEM_RESULTADO : undefined);
      atualizarResumo(pagina, chamados.length, visiveis.length, filtro);
    };

    ativarFiltros(pagina, filtro, desenharLista);
    ativarAcoesChamado(pagina, chamados, (novoAviso) => renderMeusChamados(pagina, novoAviso));
    desenharLista();
  } catch (erro) {
    mostrarErro(pagina, erro);
  }
}
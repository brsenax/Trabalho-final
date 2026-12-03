import { listarTodosChamados, obterResumoGeral } from "../clients/chamadoApi";
import { ativarAcoesAdmin } from "./acoesAdmin";
import { obterSessao } from "../sessao";
import {
  ativarFiltros, atualizarResumo, barraFiltrosChamados, filtrarChamados, filtroAtivo, filtroVazio, limparFiltro,
  MENSAGEM_SEM_RESULTADO,
} from "./filtrosChamados";
import { htmlAviso, mostrarErro, tabelaChamados, type Aviso } from "./helpers";

const GRADE = 'style="grid-template-columns:repeat(auto-fit,minmax(170px,1fr));"';

// Fica fora da função para sobreviver ao redesenho que acontece depois de gerenciar um chamado.
const filtro = filtroVazio();

export async function renderAdminDashboard(pagina: HTMLElement, aviso?: Aviso): Promise<void> {
  if (!aviso) {
    limparFiltro(filtro); // ao entrar na tela os filtros começam limpos; depois de uma ação, continuam
    pagina.innerHTML = `<p>Carregando...</p>`;
  }

  try {
    const [r, chamados] = await Promise.all([obterResumoGeral(), listarTodosChamados()]);
    const maisRecentesPrimeiro = [...chamados].reverse();

    pagina.innerHTML = `
      <h1>${obterSessao()?.usuario.perfil === "tecnico" ? "Chamados" : "Dashboard"}</h1>
      <p class="descricao">Todos os chamados abertos no sistema e a situação de cada um.</p>
      ${htmlAviso(aviso)}

      <section class="cards" ${GRADE}>
        <article class="card card-total"><p class="card-titulo">Total de chamados</p><p class="card-numero">${r.total}</p><p class="card-detalhe">Solicitações registradas</p></article>
        <article class="card card-aberto"><p class="card-titulo">Abertos</p><p class="card-numero">${r.abertos}</p><p class="card-detalhe">Aguardando atendimento</p></article>
        <article class="card card-atendimento"><p class="card-titulo">Em atendimento</p><p class="card-numero">${r.emAtendimento}</p><p class="card-detalhe">Sendo atendidos</p></article>
        <article class="card card-peca"><p class="card-titulo">Aguardando peça</p><p class="card-numero">${r.aguardandoPeca}</p><p class="card-detalhe">Parados por material</p></article>
        <article class="card card-concluido"><p class="card-titulo">Concluídos</p><p class="card-numero">${r.concluidos}</p><p class="card-detalhe">Serviços finalizados</p></article>
      </section>

      <section class="cards" ${GRADE}>
        <article class="card card-urgente"><p class="card-titulo">Urgente</p><p class="card-numero">${r.porPrioridade.URGENTE}</p><p class="card-detalhe">Atender de imediato</p></article>
        <article class="card card-alta"><p class="card-titulo">Alta prioridade</p><p class="card-numero">${r.porPrioridade.ALTA}</p><p class="card-detalhe">Requerem atenção</p></article>
        <article class="card card-media"><p class="card-titulo">Média prioridade</p><p class="card-numero">${r.porPrioridade.MEDIA}</p><p class="card-detalhe">Atendimento normal</p></article>
        <article class="card card-baixa"><p class="card-titulo">Baixa prioridade</p><p class="card-numero">${r.porPrioridade.BAIXA}</p><p class="card-detalhe">Sem urgência</p></article>
      </section>

      <h2 class="secao-titulo">Todos os chamados</h2>
      ${barraFiltrosChamados(maisRecentesPrimeiro, filtro)}
      <div id="lista-chamados"></div>`;

    // Redesenha só a lista: assim o campo de busca não perde o foco enquanto se digita.
    const desenharLista = () => {
      const visiveis = filtrarChamados(maisRecentesPrimeiro, filtro);
      pagina.querySelector("#lista-chamados")!.innerHTML =
        tabelaChamados(visiveis, true, false, true, filtroAtivo(filtro) ? MENSAGEM_SEM_RESULTADO : undefined);
      atualizarResumo(pagina, maisRecentesPrimeiro.length, visiveis.length, filtro);
    };

    ativarFiltros(pagina, filtro, desenharLista);
    ativarAcoesAdmin(pagina, maisRecentesPrimeiro, (novoAviso) => renderAdminDashboard(pagina, novoAviso));
    desenharLista();
  } catch (erro) {
    mostrarErro(pagina, erro);
  }
}
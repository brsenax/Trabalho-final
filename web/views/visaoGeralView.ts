import { listarMeusChamados, obterMeuResumo } from "../clients/chamadoApi";
import { ativarAcoesChamado } from "./acoesChamado";
import { htmlAviso, mostrarErro, tabelaChamados, type Aviso } from "./helpers";

// `aviso` é a mensagem de sucesso/erro da última ação (editar/excluir), mostrada no topo.
export async function renderVisaoGeral(pagina: HTMLElement, aviso?: Aviso): Promise<void> {
  if (!aviso) pagina.innerHTML = `<p>Carregando...</p>`;

  try {
    const [resumo, chamados] = await Promise.all([obterMeuResumo(), listarMeusChamados()]);
    const recentes = [...chamados].reverse().slice(0, 10);

    pagina.innerHTML = `
      <h1>Visão geral</h1>
      <p class="descricao">Acompanhe as suas solicitações de manutenção.</p>
      ${htmlAviso(aviso)}

      <section class="cards">
        <article class="card card-total"><p class="card-titulo">Total de chamados</p><p class="card-numero">${resumo.total}</p><p class="card-detalhe">Solicitações registradas</p></article>
        <article class="card card-aberto"><p class="card-titulo">Em aberto</p><p class="card-numero">${resumo.total - resumo.concluidos}</p><p class="card-detalhe">Precisam de atenção</p></article>
        <article class="card card-concluido"><p class="card-titulo">Concluídos</p><p class="card-numero">${resumo.concluidos}</p><p class="card-detalhe">Serviços finalizados</p></article>
      </section>

      <h2 class="secao-titulo">Chamados recentes</h2>
      ${tabelaChamados(recentes, false, true)}`;

    ativarAcoesChamado(pagina, recentes, (novoAviso) => renderVisaoGeral(pagina, novoAviso));
  } catch (erro) {
    mostrarErro(pagina, erro);
  }
}
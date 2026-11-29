import { listarMeusChamados } from "../clients/chamadoApi";
import { ativarAcoesChamado } from "./acoesChamado";
import { htmlAviso, mostrarErro, tabelaChamados, type Aviso } from "./helpers";

export async function renderMeusChamados(pagina: HTMLElement, aviso?: Aviso): Promise<void> {
  if (!aviso) pagina.innerHTML = `<p>Carregando...</p>`;

  try {
    const chamados = await listarMeusChamados();

    pagina.innerHTML = `
      <h1>Meus Chamados</h1>
      <p class="descricao">Solicitações abertas por você. Chamados com status Aberto podem ser editados ou excluídos.</p>
      ${htmlAviso(aviso)}
      ${tabelaChamados(chamados, false, true)}`;

    ativarAcoesChamado(pagina, chamados, (novoAviso) => renderMeusChamados(pagina, novoAviso));
  } catch (erro) {
    mostrarErro(pagina, erro);
  }
}
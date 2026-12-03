import { obterRelatorio } from "../clients/relatorioApi";
import { ROTULO_PRIORIDADE, ROTULO_STATUS } from "../rotulos";
import { esc, mostrarErro } from "./helpers";
import type { LinhaContagem, Perfil, Prioridade, RelatorioGeral, StatusChamado } from "../types";

const ROTULO_PERFIL: Record<Perfil, string> = { admin: "Administrador", usuario: "Usuário", tecnico: "Técnico" };
const GRADE = 'style="grid-template-columns:repeat(auto-fit,minmax(170px,1fr));"';

// --- Pequenos formatadores ---

const dataIso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

// "2026-11-30" -> "30/11/2026" (sem passar por Date, para o fuso horário não mudar o dia)
const dataBr = (iso: string) => iso.split("-").reverse().join("/");

const percentual = (parte: number, total: number) => (total === 0 ? 0 : Math.round((parte / total) * 100));

function formatarHoras(horas: number | null): string {
  if (horas === null) return "-";
  if (horas < 48) return `${horas.toLocaleString("pt-BR")} h`;
  return `${Math.floor(horas / 24)} d ${Math.round(horas % 24)} h`;
}

function textoPeriodo(r: RelatorioGeral): string {
  const { de, ate } = r.periodo;
  if (de && ate) return `Período: ${dataBr(de)} a ${dataBr(ate)} (pela data de abertura)`;
  if (de) return `Período: a partir de ${dataBr(de)} (pela data de abertura)`;
  if (ate) return `Período: até ${dataBr(ate)} (pela data de abertura)`;
  return "Período: todos os chamados";
}

// --- Pedaços da tela ---

const barra = (valor: number, total: number) =>
  `<span class="barra"><span style="width:${percentual(valor, total)}%"></span></span>`;

/** Tabela "nome | quantidade com barra | % do total". */
function tabelaComBarras(titulo: string, linhas: { nome: string; valor: number }[], total: number): string {
  return `
    <h2 class="secao-titulo">${esc(titulo)}</h2>
    <div class="tabela-rolagem"><table class="tabela">
      <thead><tr><th>${esc(titulo.replace("Por ", "").replace(/^./, (c) => c.toUpperCase()))}</th><th>Chamados</th><th>% do total</th></tr></thead>
      <tbody>
        ${linhas.map((l) => `
          <tr><td>${esc(l.nome)}</td><td>${barra(l.valor, total)}${l.valor}</td><td>${percentual(l.valor, total)}%</td></tr>`).join("")}
      </tbody>
    </table></div>`;
}

const comoContagem = (linhas: LinhaContagem[]) => linhas.map((l) => ({ nome: l.nome, valor: l.total }));

function tabelaTecnicos(r: RelatorioGeral): string {
  const linhas = r.porTecnico.map((t) => `
    <tr>
      <td>${esc(t.nome)}</td><td>${t.total}</td><td>${t.emAndamento}</td><td>${t.concluidos}</td>
      <td>${t.atrasados > 0 ? `<strong style="color:#dc2626;">${t.atrasados}</strong>` : "0"}</td>
    </tr>`).join("");

  return `
    <h2 class="secao-titulo">Por técnico</h2>
    <div class="tabela-rolagem"><table class="tabela">
      <thead><tr><th>Técnico</th><th>Chamados</th><th>Em andamento</th><th>Concluídos</th><th>Atrasados</th></tr></thead>
      <tbody>${linhas || `<tr><td colspan="5" style="text-align:center;color:#64748b;padding:20px;">Nenhum técnico cadastrado.</td></tr>`}</tbody>
    </table></div>`;
}

function tabelaUsuarios(r: RelatorioGeral): string {
  const linhas = r.porUsuario.map((u) => `
    <tr>
      <td>${esc(u.nome)}</td><td>${ROTULO_PERFIL[u.perfil]}</td><td>${esc(u.setor ?? "-")}</td>
      <td>${u.total}</td><td>${u.emAberto}</td><td>${u.concluidos}</td>
    </tr>`).join("");

  return `
    <h2 class="secao-titulo">Por usuário (todos os cadastrados)</h2>
    <div class="tabela-rolagem"><table class="tabela">
      <thead><tr><th>Usuário</th><th>Perfil</th><th>Setor</th><th>Chamados abertos por ele</th><th>Em aberto</th><th>Concluídos</th></tr></thead>
      <tbody>${linhas}</tbody>
    </table></div>`;
}

function conteudoRelatorio(r: RelatorioGeral): string {
  const s = r.resumo;
  const emAndamento = s.abertos + s.emAtendimento + s.aguardandoPeca;
  const status = ([
    ["ABERTO", s.abertos], ["EM_ATENDIMENTO", s.emAtendimento], ["AGUARDANDO_PECA", s.aguardandoPeca], ["CONCLUIDO", s.concluidos],
  ] as [StatusChamado, number][]).map(([chave, valor]) => ({ nome: ROTULO_STATUS[chave], valor }));
  const prioridades = (["URGENTE", "ALTA", "MEDIA", "BAIXA"] as Prioridade[])
    .map((p) => ({ nome: ROTULO_PRIORIDADE[p], valor: r.porPrioridade[p] }));

  return `
    <p class="descricao">${esc(textoPeriodo(r))}</p>

    <section class="cards" ${GRADE}>
      <article class="card"><p class="card-titulo">Total de chamados</p><p class="card-numero">${s.total}</p><p class="card-detalhe">Abertos no período</p></article>
      <article class="card"><p class="card-titulo">Não concluídos</p><p class="card-numero">${emAndamento}</p><p class="card-detalhe">Ainda em andamento</p></article>
      <article class="card"><p class="card-titulo">Concluídos</p><p class="card-numero">${s.concluidos}</p>
        <p class="card-detalhe">${s.concluidos > 0 ? `${percentual(s.concluidosNoPrazo, s.concluidos)}% dentro do prazo` : "Nenhum concluído"}</p></article>
      <article class="card"><p class="card-titulo">Atrasados</p><p class="card-numero" ${s.atrasados > 0 ? 'style="color:#dc2626;"' : ""}>${s.atrasados}</p><p class="card-detalhe">Prazo vencido, não concluídos</p></article>
      <article class="card"><p class="card-titulo">Tempo médio</p><p class="card-numero">${formatarHoras(s.tempoMedioConclusaoHoras)}</p><p class="card-detalhe">Da abertura à conclusão</p></article>
    </section>

    ${s.total === 0 ? `<p class="descricao">Nenhum chamado foi aberto neste período.</p>` : ""}
    ${tabelaComBarras("Por status", status, s.total)}
    ${tabelaComBarras("Por prioridade", prioridades, s.total)}
    ${tabelaComBarras("Por setor", comoContagem(r.porSetor), s.total)}
    ${tabelaComBarras("Por categoria", comoContagem(r.porCategoria), s.total)}
    ${tabelaTecnicos(r)}
    ${tabelaUsuarios(r)}`;
}

// --- A tela ---

export async function renderAdminRelatorios(pagina: HTMLElement): Promise<void> {
  pagina.innerHTML = `
    <div class="barra-acoes">
      <div>
        <h1>Relatórios</h1>
        <p class="descricao" style="margin:0;">Visão geral de todos os chamados e de todos os usuários do sistema.</p>
      </div>
      <button class="btn-secundario nao-imprimir" id="btn-imprimir">Imprimir</button>
    </div>

    <div class="filtros nao-imprimir">
      <div class="form-group"><label for="r-de">De</label><input type="date" id="r-de" /></div>
      <div class="form-group"><label for="r-ate">Até</label><input type="date" id="r-ate" /></div>
      <div class="atalhos">
        <button type="button" class="btn-secundario" data-atalho="7">Últimos 7 dias</button>
        <button type="button" class="btn-secundario" data-atalho="30">Últimos 30 dias</button>
        <button type="button" class="btn-secundario" data-atalho="mes">Este mês</button>
        <button type="button" class="btn-secundario" data-atalho="tudo">Todo o período</button>
      </div>
    </div>

    <div id="conteudo-relatorio"><p>Carregando...</p></div>`;

  const de = pagina.querySelector<HTMLInputElement>("#r-de")!;
  const ate = pagina.querySelector<HTMLInputElement>("#r-ate")!;
  const conteudo = pagina.querySelector<HTMLElement>("#conteudo-relatorio")!;

  // Se o administrador mudar o período rápido, só vale a resposta da última chamada.
  let ultimaChamada = 0;

  async function carregar(): Promise<void> {
    const minha = ++ultimaChamada;
    try {
      const relatorio = await obterRelatorio(de.value, ate.value);
      if (minha === ultimaChamada) conteudo.innerHTML = conteudoRelatorio(relatorio);
    } catch (erro) {
      if (minha === ultimaChamada) mostrarErro(conteudo, erro);
    }
  }

  de.addEventListener("change", carregar);
  ate.addEventListener("change", carregar);

  pagina.querySelector(".atalhos")!.addEventListener("click", (e) => {
    const atalho = (e.target as HTMLElement).closest<HTMLButtonElement>("button[data-atalho]")?.dataset.atalho;
    if (!atalho) return;

    const hoje = new Date();
    if (atalho === "tudo") {
      de.value = "";
      ate.value = "";
    } else if (atalho === "mes") {
      de.value = dataIso(new Date(hoje.getFullYear(), hoje.getMonth(), 1));
      ate.value = dataIso(hoje);
    } else {
      const inicio = new Date(hoje);
      inicio.setDate(hoje.getDate() - (Number(atalho) - 1)); // "últimos 7 dias" inclui hoje
      de.value = dataIso(inicio);
      ate.value = dataIso(hoje);
    }
    void carregar();
  });

  pagina.querySelector("#btn-imprimir")!.addEventListener("click", () => window.print());

  await carregar();
}
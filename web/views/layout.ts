import type { Perfil, Usuario } from "../types";
import { esc } from "./helpers";
import { CAMINHOS, type Tela } from "../rotas";                             // administrador

interface ItemMenu { tela: Tela; texto: string }

const MENU_USUARIO: ItemMenu[] = [
  { tela: "visao-geral", texto: "Visão geral" },
  { tela: "meus-chamados", texto: "Meus chamados" },
  { tela: "abrir-chamado", texto: "Abrir chamado" },
  { tela: "relatorios", texto: "Relatórios" },
];

const MENU_ADMIN: ItemMenu[] = [
  { tela: "admin-dashboard", texto: "Dashboard" },
  { tela: "admin-usuarios", texto: "Usuários" },
  { tela: "admin-relatorios", texto: "Relatórios" },
];

// O técnico atende os chamados: tem a mesma tela de gerenciar chamados do administrador (sem usuários e relatórios).
const MENU_TECNICO: ItemMenu[] = [
  { tela: "tecnico-chamados", texto: "Chamados" },
];

export const menuDo = (usuario: Usuario): ItemMenu[] =>
  usuario.perfil === "admin" ? MENU_ADMIN : usuario.perfil === "tecnico" ? MENU_TECNICO : MENU_USUARIO;

const ROTULO_PERFIL: Record<Perfil, string> = { admin: "Administrador", tecnico: "Técnico", usuario: "Usuário" };
const TITULO_PAINEL: Record<Perfil, string> = { admin: "Painel do administrador", tecnico: "Painel do técnico", usuario: "Painel de controle" };
const TITULO_MENU: Record<Perfil, string> = { admin: "Administração", tecnico: "Atendimento", usuario: "Menu principal" };

export const telaInicialDo = (usuario: Usuario): Tela => menuDo(usuario)[0].tela;

/** Desenha a moldura (menu + topo) uma única vez e devolve a área onde a tela atual deve renderizar. */
export function montarLayout(
  app: HTMLElement,
  usuario: Usuario,
  ativa: Tela,
  aoNavegar: (tela: Tela) => void,
  aoSair: () => void
): HTMLElement {
  const inicial = esc(usuario.nome.trim().charAt(0).toUpperCase() || "?");

  app.innerHTML = `
    <div class="layout">
      <aside class="sidebar">
        <div class="marca">
          <img class="marca-icone" src="/logo-chamados.png" alt="Logo ManuTech" />
          <div class="marca-texto">
            <span class="marca-nome">Manu<span>Tech</span></span>
            <span class="marca-sub">Central de chamados</span>
          </div>
        </div>
        <p class="menu-titulo">${TITULO_MENU[usuario.perfil]}</p>
        <nav class="menu">
          ${menuDo(usuario).map((m) => `<a href="${CAMINHOS[m.tela]}" data-tela="${m.tela}" class="${m.tela === ativa ? "ativo" : ""}">${m.texto}</a>`).join("")}
        </nav>
      </aside>
      <section class="conteudo">
        <header class="topo">
          <strong>${TITULO_PAINEL[usuario.perfil]}</strong>
          <div class="topo-usuario">
            <span class="avatar" aria-hidden="true">${inicial}</span>
            <div class="usuario-info">
              <span class="usuario">Olá, ${esc(usuario.nome)}</span>
              <span class="papel papel-${usuario.perfil}">${ROTULO_PERFIL[usuario.perfil]}</span>
            </div>
            <button class="sair" id="botao-sair">Sair</button>
          </div>
        </header>
        <main class="pagina" id="pagina"></main>
      </section>
    </div>`;

  app.querySelectorAll<HTMLAnchorElement>(".menu a").forEach((link) =>
    link.addEventListener("click", (e) => {
      e.preventDefault();
      aoNavegar(link.dataset.tela as Tela);
    })
  );
  app.querySelector("#botao-sair")!.addEventListener("click", aoSair);

  return app.querySelector<HTMLElement>("#pagina")!;
}

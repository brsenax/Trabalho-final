import { limparSessao, obterSessao } from "./sessao";
import { renderLogin } from "./views/loginView";
import { montarLayout, menuDo, telaInicialDo } from "./views/layout";
import { CAMINHOS, TITULOS, telaDoCaminho, type Tela } from "./rotas";
import { renderVisaoGeral } from "./views/visaoGeralView";
import { renderMeusChamados } from "./views/meusChamadosView";
import { renderAbrirChamado } from "./views/abrirChamadoView";
import { renderRelatorios } from "./views/relatoriosView";
import { renderAdminDashboard } from "./views/adminDashboardView";
import { renderAdminUsuarios } from "./views/adminUsuariosView";
import { renderAdminRelatorios } from "./views/adminRelatoriosView";
import type { Usuario } from "./types";

const app = document.querySelector<HTMLElement>("#app")!;

const telas: Record<Tela, (pagina: HTMLElement) => void | Promise<void>> = {
  "visao-geral": renderVisaoGeral,
  "meus-chamados": renderMeusChamados,
  "abrir-chamado": renderAbrirChamado,
  "relatorios": renderRelatorios,
  "admin-dashboard": renderAdminDashboard,
  "admin-usuarios": renderAdminUsuarios,
  "admin-relatorios": renderAdminRelatorios,
};

// Só desenha a tela (não mexe no endereço do navegador).
function mostrar(tela: Tela, usuario: Usuario): void {
  document.title = `${TITULOS[tela]} | Sistema de Chamados`;
  const pagina = montarLayout(app, usuario, tela, (t) => irPara(t, usuario), sair);
  void telas[tela](pagina);
}

// Muda o endereço (cria uma entrada no histórico, para o botão Voltar funcionar) e desenha a tela.
function irPara(tela: Tela, usuario: Usuario, substituir = false): void {
  if (location.pathname !== CAMINHOS[tela]) {
    history[substituir ? "replaceState" : "pushState"](null, "", CAMINHOS[tela]);
  }
  mostrar(tela, usuario);
}

function sair(): void {
  limparSessao();
  history.replaceState(null, "", "/login");
  iniciar();
}

// Ponto único de decisão: olha quem está logado e qual é o endereço, e escolhe o que mostrar.
function iniciar(): void {
  let sessao = obterSessao();

  // Sessão salva por uma versão antiga (sem perfil) não serve mais: pede login de novo.
  if (sessao && !sessao.usuario.perfil) {
    limparSessao();
    sessao = null;
  }

  const pedida = telaDoCaminho(location.pathname);

  if (!sessao) {
    // Deslogado: mostra o login. Se o endereço era de uma tela válida, mantém para voltar a ela depois do login.
    if (!pedida) history.replaceState(null, "", "/login");
    document.title = "Entrar | Sistema de Chamados";
    renderLogin(app, iniciar);
    return;
  }

  // Logado: só abre a tela pedida se o perfil tiver acesso a ela; senão vai para a tela inicial do perfil.
  const permitidas = menuDo(sessao.usuario).map((m) => m.tela);
  if (pedida && permitidas.includes(pedida)) mostrar(pedida, sessao.usuario);
  else irPara(telaInicialDo(sessao.usuario), sessao.usuario, true);
}

// Botões Voltar/Avançar do navegador: redesenha conforme o endereço.
window.addEventListener("popstate", iniciar);

iniciar();

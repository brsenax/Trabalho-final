import { login, redefinirSenha, solicitarRecuperacaoSenha } from "../clients/usuarioApi";
import { salvarSessao } from "../sessao";

type Modo = "login" | "solicitar" | "redefinir";

export function renderLogin(app: HTMLElement, aoLogar: () => void, erroInicial?: string): void {
  app.innerHTML = `
    <div class="login-container">
      <div class="login-card">
        <img class="logo-login" src="/logo-chamados.png" alt="Logo do sistema de chamados" />
        <h1 id="titulo-card">Bem-vindo</h1>
        <p id="subtitulo-card">Entre no sistema de chamados de manutenção.</p>

        <form id="form-login">
          <div class="form-group">
            <label for="email">Usuário / E-mail</label>
            <input type="email" id="email" placeholder="Digite seu e-mail" required />
          </div>
          <div class="form-group">
            <label for="senha">Senha</label>
            <input type="password" id="senha" placeholder="Digite sua senha" required />
            <div style="text-align:right;margin-top:6px;">
              <a href="#" id="link-esqueceu-senha" style="font-size:.85rem;color:#2563eb;text-decoration:none;">Esqueceu a senha?</a>
            </div>
          </div>
          <button type="submit" class="btn-primary">Entrar no sistema</button>
        </form>

        <form id="form-solicitar" style="display:none;">
          <div class="form-group">
            <label for="rec-email">E-mail cadastrado</label>
            <input type="email" id="rec-email" placeholder="Digite seu e-mail" required />
          </div>
          <button type="submit" class="btn-primary">Enviar link de recuperação</button>
          <div style="text-align:center;margin-top:12px;">
            <a href="#" id="link-voltar-solicitar" style="font-size:.85rem;color:#64748b;text-decoration:none;">Voltar para o login</a>
          </div>
        </form>

        <form id="form-redefinir" style="display:none;">
          <div class="form-group">
            <label for="rec-nova-senha">Nova senha</label>
            <input type="password" id="rec-nova-senha" minlength="6" maxlength="128" required />
          </div>
          <button type="submit" class="btn-primary">Redefinir senha</button>
        </form>

        <p id="mensagem-feedback" style="margin-top:12px;font-size:.9rem;text-align:center;"></p>
      </div>
    </div>`;

  const $ = <T extends HTMLElement>(id: string) => app.querySelector<T>(`#${id}`)!;
  const formLogin = $<HTMLFormElement>("form-login");
  const formSolicitar = $<HTMLFormElement>("form-solicitar");
  const formRedefinir = $<HTMLFormElement>("form-redefinir");
  const titulo = $("titulo-card");
  const subtitulo = $("subtitulo-card");
  const feedback = $("mensagem-feedback");
  let tokenReset = new URLSearchParams(location.hash.slice(1)).get("reset");

  const avisar = (texto: string, ok: boolean) => {
    feedback.style.color = ok ? "#16a34a" : "#dc2626";
    feedback.textContent = texto;
  };

  const alternar = (modo: Modo) => {
    formLogin.style.display = modo === "login" ? "block" : "none";
    formSolicitar.style.display = modo === "solicitar" ? "block" : "none";
    formRedefinir.style.display = modo === "redefinir" ? "block" : "none";
    titulo.textContent = modo === "login" ? "Bem-vindo" : modo === "solicitar" ? "Recuperar senha" : "Definir nova senha";
    subtitulo.textContent = modo === "login"
      ? "Entre no sistema de chamados de manutenção."
      : modo === "solicitar"
        ? "Enviaremos um link se o e-mail estiver cadastrado."
        : "O link de redefinição é válido por 30 minutos.";
    feedback.textContent = "";
  };

  $("link-esqueceu-senha").addEventListener("click", (e) => {
    e.preventDefault();
    alternar("solicitar");
  });
  $("link-voltar-solicitar").addEventListener("click", (e) => {
    e.preventDefault();
    alternar("login");
  });

  formLogin.addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const { usuario } = await login($<HTMLInputElement>("email").value, $<HTMLInputElement>("senha").value);
      salvarSessao({ usuario });
      aoLogar();
    } catch (erro) {
      avisar(erro instanceof Error ? erro.message : "Erro ao fazer login.", false);
    }
  });

  formSolicitar.addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const { mensagem } = await solicitarRecuperacaoSenha($<HTMLInputElement>("rec-email").value);
      avisar(mensagem, true);
      formSolicitar.reset();
    } catch (erro) {
      avisar(erro instanceof Error ? erro.message : "Erro ao solicitar redefinição.", false);
    }
  });

  formRedefinir.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!tokenReset) {
      avisar("Link de redefinição inválido ou expirado.", false);
      return;
    }
    try {
      const { mensagem } = await redefinirSenha(tokenReset, $<HTMLInputElement>("rec-nova-senha").value);
      tokenReset = null;
      history.replaceState(null, "", `${location.pathname}${location.search}`);
      formRedefinir.reset();
      alternar("login");
      avisar(mensagem, true);
    } catch (erro) {
      avisar(erro instanceof Error ? erro.message : "Erro ao redefinir senha.", false);
    }
  });

  if (tokenReset) alternar("redefinir");
  else if (erroInicial) avisar(erroInicial, false);
}

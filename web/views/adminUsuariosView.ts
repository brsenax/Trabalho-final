import { atualizarUsuario, criarUsuario, excluirUsuario, listarUsuarios } from "../clients/usuarioAdminApi";
import { listarSetores } from "../clients/catalogoApi";
import { obterSessao } from "../sessao";
import { esc, mostrarErro } from "./helpers";
import type { OpcaoLista, Perfil, UsuarioGerenciado } from "../types";

const ROTULO_PERFIL: Record<Perfil, string> = { admin: "Administrador", usuario: "Usuário", tecnico: "Técnico" };

// 12345678901 -> 123.456.789-01 (só para exibir; no banco ficam apenas os dígitos)
const formatarCpf = (cpf: string) => cpf.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, "$1.$2.$3-$4");

// Ignora maiúsculas e acentos: "joão" encontra "Joao".
const normalizar = (texto: string) =>
  texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

export async function renderAdminUsuarios(pagina: HTMLElement): Promise<void> {
  pagina.innerHTML = `<p>Carregando...</p>`;

  let setores: OpcaoLista[];
  let usuarios: UsuarioGerenciado[];
  try {
    [setores, usuarios] = await Promise.all([listarSetores(), listarUsuarios()]);
  } catch (erro) {
    return mostrarErro(pagina, erro);
  }

  const meuId = obterSessao()?.usuario.id_user;
  const nomeDoSetor = (id: number | null) => setores.find((s) => s.id === id)?.nome ?? "-";

  // Estado da tela: a lista de usuários vem do servidor; o resto só controla o que é exibido.
  let formAberto = false;
  let editando: UsuarioGerenciado | null = null; // null = criando um novo
  let aviso: { texto: string; ok: boolean } | null = null;
  // Filtros da lista (tudo acontece aqui no navegador: a lista inteira já veio do servidor).
  const filtro = { texto: "", perfil: "", setor: "" }; // "" = todos; no setor, "sem" = usuários sem setor

  const filtrosAtivos = () => filtro.texto !== "" || filtro.perfil !== "" || filtro.setor !== "";

  function limparFiltros(): void {
    filtro.texto = "";
    filtro.perfil = "";
    filtro.setor = "";
  }

  function usuariosFiltrados(): UsuarioGerenciado[] {
    const busca = normalizar(filtro.texto);
    const digitos = busca.replace(/\D/g, ""); // acha CPF e telefone com ou sem pontuação

    return usuarios.filter((u) => {
      if (filtro.perfil && u.perfil !== filtro.perfil) return false;
      if (filtro.setor === "sem" && u.setorId !== null) return false;
      if (filtro.setor !== "" && filtro.setor !== "sem" && u.setorId !== Number(filtro.setor)) return false;
      if (!busca) return true;

      return (
        normalizar(`${u.nome} ${u.email} ${u.telefone}`).includes(busca) ||
        (digitos !== "" && ((u.cpf ?? "").includes(digitos) || u.telefone.replace(/\D/g, "").includes(digitos)))
      );
    });
  }

  function barraFiltros(): string {
    return `
      <div class="filtros">
        <div class="form-group filtro-busca">
          <label for="f-busca">Buscar</label>
          <input type="search" id="f-busca" placeholder="Nome, e-mail, telefone ou CPF" autocomplete="off" value="${esc(filtro.texto)}" />
        </div>
        <div class="form-group">
          <label for="f-perfil">Perfil</label>
          <select id="f-perfil">
            <option value="">Todos</option>
            ${(Object.keys(ROTULO_PERFIL) as Perfil[]).map((p) => `<option value="${p}" ${filtro.perfil === p ? "selected" : ""}>${ROTULO_PERFIL[p]}</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label for="f-setor">Setor</label>
          <select id="f-setor">
            <option value="">Todos</option>
            <option value="sem" ${filtro.setor === "sem" ? "selected" : ""}>Sem setor</option>
            ${setores.map((s) => `<option value="${s.id}" ${filtro.setor === String(s.id) ? "selected" : ""}>${esc(s.nome)}</option>`).join("")}
          </select>
        </div>
        <div class="filtros-resumo">
          <span id="contador"></span>
          <button type="button" class="btn-secundario" id="f-limpar">Limpar filtros</button>
        </div>
      </div>`;
  }

  // Redesenha só a tabela (e o contador): assim o campo de busca não perde o foco enquanto se digita.
  function atualizarLista(): void {
    pagina.querySelector("#lista-usuarios")!.innerHTML = tabela();
    pagina.querySelector("#contador")!.textContent = `Mostrando ${usuariosFiltrados().length} de ${usuarios.length}`;
    pagina.querySelector<HTMLElement>("#f-limpar")!.style.display = filtrosAtivos() ? "" : "none";
  }

  async function recarregar(): Promise<void> {
    usuarios = await listarUsuarios();
    desenhar();
  }

  function formulario(): string {
    const u = editando;
    const euMesmo = u !== null && u.id_user === meuId;
    return `
      <div class="login-card" style="max-width:700px;margin:0 0 24px;">
        <h2 class="secao-titulo" style="margin-top:0;">${u ? "Editar usuário" : "Novo usuário"}</h2>
        <form id="form-usuario">
          <div class="form-linha">
            <div class="form-group">
              <label for="u-nome">Nome</label>
              <input type="text" id="u-nome" maxlength="100" value="${esc(u?.nome ?? "")}" required />
            </div>
            <div class="form-group">
              <label for="u-email">E-mail</label>
              <input type="email" id="u-email" maxlength="120" value="${esc(u?.email ?? "")}" required />
            </div>
          </div>
          <div class="form-linha">
            <div class="form-group">
              <label for="u-telefone">Telefone</label>
              <input type="text" id="u-telefone" maxlength="20" value="${esc(u?.telefone ?? "")}" />
            </div>
            <div class="form-group">
              <label for="u-setor">Setor</label>
              <select id="u-setor">
                <option value="">Sem setor</option>
                ${setores.map((s) => `<option value="${s.id}" ${u?.setorId === s.id ? "selected" : ""}>${esc(s.nome)}</option>`).join("")}
              </select>
            </div>
          </div>
          <div class="form-linha">
            <div class="form-group">
              <label for="u-perfil">Perfil</label>
              <select id="u-perfil" ${euMesmo ? 'disabled title="Você não pode alterar o seu próprio perfil"' : ""}>
                <option value="usuario" ${u?.perfil === "usuario" || !u ? "selected" : ""}>Usuário</option>
                <option value="tecnico" ${u?.perfil === "tecnico" ? "selected" : ""}>Técnico</option>
                <option value="admin" ${u?.perfil === "admin" ? "selected" : ""}>Administrador</option>
              </select>
            </div>
            <div class="form-group">
              <label for="u-senha">Senha</label>
              <input type="password" id="u-senha" minlength="6" autocomplete="new-password"
                     placeholder="${u ? "Deixe em branco para manter a atual" : "Mínimo 6 caracteres"}" ${u ? "" : "required"} />
            </div>
          </div>
          <div class="form-group" id="grupo-cpf" style="${u?.perfil === "tecnico" ? "" : "display:none;"}">
            <label for="u-cpf">CPF do técnico</label>
            <input type="text" id="u-cpf" maxlength="14" inputmode="numeric" placeholder="000.000.000-00"
                   value="${esc(u?.cpf ? formatarCpf(u.cpf) : "")}" />
            <small style="color:#64748b;">Técnicos ainda não acessam o sistema: servem para ser atribuídos aos chamados.</small>
          </div>
          <div class="form-botoes">
            <button type="submit" class="btn-primary">${u ? "Salvar alterações" : "Criar usuário"}</button>
            <button type="button" class="btn-secundario" id="btn-cancelar">Cancelar</button>
          </div>
        </form>
        <p id="mensagem-feedback" style="color:#dc2626;"></p>
      </div>`;
  }

  function tabela(): string {
    const visiveis = usuariosFiltrados();
    const semResultado = visiveis.length === 0
      ? `<tr><td colspan="7" style="text-align:center;color:#64748b;padding:20px;">Nenhum usuário encontrado com esses filtros.</td></tr>`
      : "";

    const linhas = visiveis.map((u) => {
      const euMesmo = u.id_user === meuId;
      return `
        <tr>
          <td>${esc(u.nome)}${euMesmo ? " <em>(você)</em>" : ""}</td>
          <td>${esc(u.email)}</td>
          <td>${esc(u.telefone || "-")}</td>
          <td>${esc(nomeDoSetor(u.setorId))}</td>
          <td>${ROTULO_PERFIL[u.perfil]}</td>
          <td style="white-space:nowrap;">${u.cpf ? esc(formatarCpf(u.cpf)) : "-"}</td>
          <td>
            <div class="acoes-linha">
              <button class="btn-tabela" data-acao="editar" data-id="${u.id_user}">Editar</button>
              <button class="btn-tabela perigo" data-acao="excluir" data-id="${u.id_user}"
                      ${euMesmo ? 'disabled title="Você não pode excluir o seu próprio usuário"' : ""}>Excluir</button>
            </div>
          </td>
        </tr>`;
    }).join("") + semResultado;

    return `
      <table class="tabela">
        <thead><tr><th>Nome</th><th>E-mail</th><th>Telefone</th><th>Setor</th><th>Perfil</th><th>CPF</th><th>Ações</th></tr></thead>
        <tbody>${linhas}</tbody>
      </table>`;
  }

  function desenhar(): void {
    pagina.innerHTML = `
      <div class="barra-acoes">
        <div>
          <h1>Gerenciamento de usuários</h1>
          <p class="descricao" style="margin:0;">Cadastro, edição e exclusão de usuários.</p>
        </div>
        ${formAberto ? "" : `<button class="btn-primary btn-novo" id="btn-novo">+ Novo usuário</button>`}
      </div>
      ${aviso ? `<div class="aviso ${aviso.ok ? "ok" : "erro"}">${esc(aviso.texto)}</div>` : ""}
      ${formAberto ? formulario() : ""}
      ${barraFiltros()}
      <div id="lista-usuarios"></div>`;
    aviso = null; // o aviso aparece uma vez só

    pagina.querySelector("#btn-novo")?.addEventListener("click", () => {
      editando = null;
      formAberto = true;
      desenhar();
    });

    pagina.querySelector("#btn-cancelar")?.addEventListener("click", () => {
      formAberto = false;
      editando = null;
      desenhar();
    });

    pagina.querySelector("#form-usuario")?.addEventListener("submit", salvar);

    // O campo CPF só aparece (e só é obrigatório) quando o perfil escolhido é Técnico.
    const seletorPerfil = pagina.querySelector<HTMLSelectElement>("#u-perfil");
    const atualizarCampoCpf = () => {
      const ehTecnico = seletorPerfil?.value === "tecnico";
      pagina.querySelector<HTMLElement>("#grupo-cpf")?.style.setProperty("display", ehTecnico ? "" : "none");
      pagina.querySelector<HTMLInputElement>("#u-cpf")?.toggleAttribute("required", ehTecnico);
    };
    seletorPerfil?.addEventListener("change", atualizarCampoCpf);
    atualizarCampoCpf();

    // Filtros: cada mudança atualiza só a lista.
    pagina.querySelector<HTMLInputElement>("#f-busca")!.addEventListener("input", (e) => {
      filtro.texto = (e.target as HTMLInputElement).value;
      atualizarLista();
    });
    pagina.querySelector<HTMLSelectElement>("#f-perfil")!.addEventListener("change", (e) => {
      filtro.perfil = (e.target as HTMLSelectElement).value;
      atualizarLista();
    });
    pagina.querySelector<HTMLSelectElement>("#f-setor")!.addEventListener("change", (e) => {
      filtro.setor = (e.target as HTMLSelectElement).value;
      atualizarLista();
    });
    pagina.querySelector("#f-limpar")!.addEventListener("click", () => {
      limparFiltros();
      desenhar();
    });
    atualizarLista();

    // Um único ouvinte para todos os botões Editar/Excluir da tabela.
    pagina.querySelector("#lista-usuarios")!.addEventListener("click", (e) => {
      const botao = (e.target as HTMLElement).closest<HTMLButtonElement>("button[data-acao]");
      if (!botao) return;
      const usuario = usuarios.find((u) => u.id_user === Number(botao.dataset.id));
      if (!usuario) return;

      if (botao.dataset.acao === "editar") {
        editando = usuario;
        formAberto = true;
        desenhar();
        pagina.querySelector("#form-usuario")?.scrollIntoView({ behavior: "smooth" });
      } else {
        void excluir(usuario);
      }
    });
  }

  async function salvar(e: Event): Promise<void> {
    e.preventDefault();
    const valor = (id: string) => pagina.querySelector<HTMLInputElement | HTMLSelectElement>(`#${id}`)!.value;
    const feedback = pagina.querySelector<HTMLElement>("#mensagem-feedback")!;

    const dados = {
      nome: valor("u-nome"),
      email: valor("u-email"),
      telefone: valor("u-telefone"),
      setorId: valor("u-setor") ? Number(valor("u-setor")) : null,
      perfil: valor("u-perfil") as Perfil,
      senha: valor("u-senha") || undefined,
      cpf: valor("u-perfil") === "tecnico" ? valor("u-cpf") : undefined,
    };

    try {
      const criando = editando === null;
      const { mensagem } = editando
        ? await atualizarUsuario(editando.id_user, dados)
        : await criarUsuario(dados);
      if (criando) limparFiltros(); // o usuário novo não pode ficar escondido por um filtro ativo
      formAberto = false;
      editando = null;
      aviso = { texto: mensagem, ok: true };
      await recarregar();
    } catch (erro) {
      // Mantém o formulário aberto com o que foi digitado e mostra o motivo.
      feedback.textContent = erro instanceof Error ? erro.message : "Erro ao salvar usuário.";
    }
  }

  async function excluir(usuario: UsuarioGerenciado): Promise<void> {
    if (!window.confirm(`Excluir o usuário "${usuario.nome}"? Esta ação não pode ser desfeita.`)) return;

    try {
      const { mensagem } = await excluirUsuario(usuario.id_user);
      aviso = { texto: mensagem, ok: true };
    } catch (erro) {
      aviso = { texto: erro instanceof Error ? erro.message : "Erro ao excluir usuário.", ok: false };
    }
    await recarregar();
  }

  desenhar();
}
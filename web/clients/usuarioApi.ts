import { requisicao } from "./http";
import type { Usuario } from "../types";

export function login(email: string, senha: string) {
  return requisicao<{ usuario: Usuario }>("/usuarios/login", {
    metodo: "POST",
    corpo: { email, senha },
  });
}

export function recuperarSenha(email: string, novaSenha: string) {
  return requisicao<{ mensagem: string }>("/usuarios/recuperar-senha", {
    metodo: "POST",
    corpo: { email, novaSenha },
  });
}

/** Quem está logado, segundo o cookie da sessão. Dá 401 se não houver sessão válida. */
export function obterUsuarioLogado() {
  return requisicao<{ usuario: Usuario }>("/usuarios/eu");
}

/** O servidor manda o navegador apagar o cookie da sessão. */
export function logout() {
  return requisicao<{ mensagem: string }>("/usuarios/logout", { metodo: "POST" });
}

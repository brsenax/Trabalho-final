import { requisicao } from "./http";
import type { Usuario } from "../types";

export function login(email: string, senha: string) {
  return requisicao<{ usuario: Usuario }>("/usuarios/login", {
    metodo: "POST",
    corpo: { email, senha },
  });
}

export function obterSessaoAtual() {
  return requisicao<{ usuario: Usuario }>("/usuarios/sessao");
}

export function logout() {
  return requisicao<void>("/usuarios/logout", { metodo: "POST" });
}

export function solicitarRecuperacaoSenha(email: string) {
  return requisicao<{ mensagem: string }>("/usuarios/recuperar-senha", {
    metodo: "POST",
    corpo: { email },
  });
}

export function redefinirSenha(token: string, novaSenha: string) {
  return requisicao<{ mensagem: string }>("/usuarios/redefinir-senha", {
    metodo: "POST",
    corpo: { token, novaSenha },
  });
}

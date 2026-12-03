// Mapa único entre "tela" e "endereço" (URL). Para criar uma tela nova: acrescente aqui.
export type Tela =
  | "visao-geral" | "meus-chamados" | "abrir-chamado" | "relatorios"   // usuário comum
  | "admin-dashboard" | "admin-usuarios" | "admin-relatorios"                // administrador
  | "tecnico-chamados";                                                   // técnico

export const CAMINHOS: Record<Tela, string> = {
  "visao-geral": "/visao-geral",
  "meus-chamados": "/meus-chamados",
  "abrir-chamado": "/abrir-chamado",
  "relatorios": "/relatorios",
  "admin-dashboard": "/admin/dashboard",
  "admin-usuarios": "/admin/usuarios",
  "admin-relatorios": "/admin/relatorios",
  "tecnico-chamados": "/tecnico/chamados",
};

export const TITULOS: Record<Tela, string> = {
  "visao-geral": "Visão geral",
  "meus-chamados": "Meus chamados",
  "abrir-chamado": "Abrir chamado",
  "relatorios": "Relatórios",
  "admin-dashboard": "Dashboard",
  "admin-usuarios": "Usuários",
  "admin-relatorios": "Relatórios",
  "tecnico-chamados": "Chamados",
};

/** Descobre qual tela corresponde ao endereço atual (ou undefined se não existir). */
export function telaDoCaminho(caminho: string): Tela | undefined {
  const limpo = caminho.length > 1 ? caminho.replace(/\/+$/, "") : caminho; // aceita "/meus-chamados/"
  return (Object.keys(CAMINHOS) as Tela[]).find((t) => CAMINHOS[t] === limpo);
}
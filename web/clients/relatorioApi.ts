import { requisicao } from "./http";
import type { RelatorioGeral } from "../types";

/** `de` e `ate` no formato "AAAA-MM-DD"; vazio = sem limite. Só o administrador consegue chamar. */
export function obterRelatorio(de: string, ate: string) {
  const consulta = new URLSearchParams();
  if (de) consulta.set("de", de);
  if (ate) consulta.set("ate", ate);
  const texto = consulta.toString();
  return requisicao<RelatorioGeral>(`/admin/relatorios${texto ? `?${texto}` : ""}`);
}
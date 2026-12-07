import { limparSessao, obterSessao } from "../sessao";

export class ApiError extends Error {
  constructor(mensagem: string, public status: number) {
    super(mensagem);
  }
}

interface Opcoes {
  metodo?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  corpo?: unknown;
}

function obterTokenCsrf(): string | undefined {
  const cookie = document.cookie.split("; ").find((item) => item.startsWith("csrf_token="));
  return cookie ? decodeURIComponent(cookie.slice("csrf_token=".length)) : undefined;
}

/** Único ponto que fala com o backend. O prefixo /api é redirecionado pelo Vite (ver vite.config.ts). */
export async function requisicao<T>(caminho: string, { metodo = "GET", corpo }: Opcoes = {}): Promise<T> {
  const sessao = obterSessao();
  const csrfToken = obterTokenCsrf();

  let resposta: Response;
  try {
    resposta = await fetch(`/api${caminho}`, {
      method: metodo,
      credentials: "include",
      headers: {
        ...(corpo !== undefined && { "Content-Type": "application/json" }),
        ...(csrfToken && { "X-CSRF-Token": csrfToken }),
      },
      body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
    });
  } catch {
    throw new ApiError("Erro de conexão com o servidor.", 0);
  }

  const dados = await resposta.json().catch(() => null);

  if (!resposta.ok) {
    if (resposta.status === 401 && sessao) {
      limparSessao();
      window.location.reload();
    }
    throw new ApiError(dados?.erro ?? "Erro inesperado.", resposta.status);
  }

  return dados as T;
}

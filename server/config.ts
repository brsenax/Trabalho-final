// Os valores vêm do arquivo .env (carregado em server.ts). Veja .env.example.
export const JWT_SECRET = process.env.JWT_SECRET ?? "dev-secret-troque-em-producao";
const SESSAO_EM_HORAS = 8;
export const JWT_EXPIRA_EM = `${SESSAO_EM_HORAS}h`;

// Cookie da sessão: o token JWT viaja nele, e o JavaScript do navegador não consegue lê-lo (httpOnly).
export const NOME_COOKIE_SESSAO = "sessao";
export const OPCOES_COOKIE_SESSAO = {
  httpOnly: true,                                  // document.cookie não enxerga: protege o token contra XSS
  sameSite: "lax" as const,                        // não é enviado em requisições vindas de outros sites: protege contra CSRF
  secure: process.env.NODE_ENV === "production",   // em produção só trafega por HTTPS
  path: "/",
  maxAge: SESSAO_EM_HORAS * 60 * 60 * 1000,        // mesma duração do JWT (em milissegundos)
};
// Endereço do front permitido a chamar a API com cookies (CORS com credenciais não aceita "*").
export const ORIGEM_FRONT = process.env.ORIGEM_FRONT ?? "http://localhost:5173";
export const PORTA = Number(process.env.PORT ?? 3000);

export const DB = {
  host: process.env.DB_HOST ?? "localhost",
  port: Number(process.env.DB_PORT ?? 3306),
  user: process.env.DB_USER ?? "root",
  password: process.env.DB_PASSWORD ?? "",
  database: process.env.DB_NAME ?? "central_chamados",
};
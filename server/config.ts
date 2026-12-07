import "dotenv/config";

const jwtSecret = process.env.JWT_SECRET ?? "";
if (Buffer.byteLength(jwtSecret, "utf8") < 32) {
  throw new Error("JWT_SECRET deve estar definido e conter pelo menos 32 bytes.");
}

export const JWT_SECRET = jwtSecret;
export const JWT_EXPIRA_EM = "8h";
export const JWT_COOKIE = "access_token";
export const CSRF_COOKIE = "csrf_token";
export const JWT_COOKIE_MAX_AGE = 8 * 60 * 60 * 1000;
export const PORTA = Number(process.env.PORT ?? 3000);
export const URL_FRONTEND = process.env.APP_URL ?? "http://localhost:5173";
export const ORIGENS_PERMITIDAS = (process.env.CORS_ORIGINS ?? "http://localhost:5173,http://127.0.0.1:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

export const SMTP = {
  host: process.env.SMTP_HOST ?? "",
  port: Number(process.env.SMTP_PORT ?? 587),
  secure: process.env.SMTP_SECURE === "true",
  user: process.env.SMTP_USER ?? "",
  password: process.env.SMTP_PASSWORD ?? "",
  from: process.env.SMTP_FROM ?? process.env.SMTP_USER ?? "",
};
if (
  process.env.NODE_ENV === "production" &&
  (!SMTP.host || !SMTP.from || (!!SMTP.user !== !!SMTP.password))
) {
  throw new Error("SMTP_HOST e SMTP_FROM são obrigatórios em produção; SMTP_USER e SMTP_PASSWORD devem ser configurados juntos.");
}

export const DB = {
  host: process.env.DB_HOST ?? "localhost",
  port: Number(process.env.DB_PORT ?? 3306),
  user: process.env.DB_USER ?? "root",
  password: process.env.DB_PASSWORD ?? "",
  database: process.env.DB_NAME ?? "central_chamados",
};
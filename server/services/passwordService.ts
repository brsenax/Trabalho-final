import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import type { ScryptOptions } from "node:crypto";

const TAMANHO_HASH = 64;
const OPCOES_SCRYPT: ScryptOptions = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
export const SENHA_MINIMA = 6;
export const SENHA_MAXIMA = 128;

function derivarHash(senha: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCallback(senha, salt, TAMANHO_HASH, OPCOES_SCRYPT, (erro, resultado) => {
      if (erro) reject(erro);
      else resolve(resultado);
    });
  });
}

export function senhaJaHasheada(senha: string | undefined): boolean {
  return senha?.startsWith("scrypt$") ?? false;
}

export async function hashSenha(senha: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await derivarHash(senha, salt);
  return `scrypt$${salt.toString("base64url")}$${hash.toString("base64url")}`;
}

export async function verificarSenha(
  senhaArmazenada: string | undefined,
  senhaInformada: string
): Promise<{ valida: boolean; precisaMigrar: boolean }> {
  if (!senhaArmazenada) return { valida: false, precisaMigrar: false };

  if (senhaJaHasheada(senhaArmazenada)) {
    const [algoritmo, saltCodificado, hashCodificado] = senhaArmazenada.split("$");
    if (algoritmo !== "scrypt" || !saltCodificado || !hashCodificado) {
      return { valida: false, precisaMigrar: false };
    }

    const salt = Buffer.from(saltCodificado, "base64url");
    const hashEsperado = Buffer.from(hashCodificado, "base64url");
    if (salt.length !== 16 || hashEsperado.length !== TAMANHO_HASH) {
      return { valida: false, precisaMigrar: false };
    }

    const hashRecebido = await derivarHash(senhaInformada, salt);
    return {
      valida: timingSafeEqual(hashEsperado, hashRecebido),
      precisaMigrar: false,
    };
  }

  const hashArmazenado = createHash("sha256").update(senhaArmazenada).digest();
  const hashInformado = createHash("sha256").update(senhaInformada).digest();
  return { valida: timingSafeEqual(hashArmazenado, hashInformado), precisaMigrar: true };
}

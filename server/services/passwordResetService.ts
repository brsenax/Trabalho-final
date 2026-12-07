import { createHash, randomBytes } from "node:crypto";
import type { UsuarioRepository } from "../repositories/usuarioRepository.js";
import type { PasswordResetRepository } from "../repositories/passwordResetRepository.js";
import { URL_FRONTEND } from "../config.js";
import { ErroDeValidacao, ErroNaoAutorizado } from "../errors.js";
import { EmailService } from "./emailService.js";
import { hashSenha, SENHA_MAXIMA, SENHA_MINIMA } from "./passwordService.js";

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export class PasswordResetService {
  constructor(
    private usuarioRepository: UsuarioRepository,
    private resetRepository: PasswordResetRepository,
    private emailService: EmailService
  ) {}

  async solicitar(email: string): Promise<void> {
    const usuario = await this.usuarioRepository.buscarPorEmail(email.trim());
    if (!usuario) return;

    const token = randomBytes(32).toString("base64url");
    await this.resetRepository.criar(hashToken(token), usuario.id_user);

    const link = new URL("/login", URL_FRONTEND);
    link.hash = `reset=${token}`;
    await this.emailService.enviarLinkRedefinicao(usuario.email, link.toString());
  }

  async redefinir(token: string, novaSenha: string): Promise<void> {
    if (novaSenha.length < SENHA_MINIMA || novaSenha.length > SENHA_MAXIMA) {
      throw new ErroDeValidacao(`A senha deve ter entre ${SENHA_MINIMA} e ${SENHA_MAXIMA} caracteres.`);
    }
    if (!/^[A-Za-z0-9_-]{43}$/.test(token)) {
      throw new ErroNaoAutorizado("Link de redefinição inválido ou expirado.");
    }

    const atualizada = await this.resetRepository.consumir(hashToken(token), await hashSenha(novaSenha));
    if (!atualizada) throw new ErroNaoAutorizado("Link de redefinição inválido ou expirado.");
  }
}

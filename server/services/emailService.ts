import nodemailer from "nodemailer";
import { SMTP } from "../config.js";

export class EmailService {
  async enviarLinkRedefinicao(email: string, link: string): Promise<void> {
    if (!SMTP.host || !SMTP.from || (!!SMTP.user !== !!SMTP.password)) {
      throw new Error("Configure SMTP_HOST, SMTP_FROM e as credenciais SMTP no ambiente.");
    }

    const transporter = nodemailer.createTransport({
      host: SMTP.host,
      port: SMTP.port,
      secure: SMTP.secure || SMTP.port === 465,
      ...(SMTP.user && { auth: { user: SMTP.user, pass: SMTP.password } }),
    });

    await transporter.sendMail({
      from: SMTP.from,
      to: email,
      subject: "Redefinição de senha",
      text: `Use este link para redefinir sua senha. Ele expira em 30 minutos e só pode ser usado uma vez:\n\n${link}\n\nSe você não solicitou a redefinição, ignore esta mensagem.`,
    });
  }
}

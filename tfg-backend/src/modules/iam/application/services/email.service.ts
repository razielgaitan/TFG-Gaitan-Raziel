import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private transporter: nodemailer.Transporter;

  constructor(private readonly configService: ConfigService) {
    const secure =
      this.configService.get<string>('SMTP_SECURE', 'false') === 'true';
    const port = parseInt(
      this.configService.get<string>('SMTP_PORT', '587'),
      10,
    );

    this.transporter = nodemailer.createTransport({
      host: this.configService.getOrThrow<string>('SMTP_HOST'),
      port,
      secure,
      auth: {
        user: this.configService.getOrThrow<string>('SMTP_USER'),
        pass: this.configService.getOrThrow<string>('SMTP_PASS'),
      },
    });
  }

  async sendPasswordResetEmail(
    to: string,
    fullName: string,
    resetUrl: string,
  ): Promise<void> {
    const fromName = this.configService.get<string>('SMTP_FROM_NAME');
    const fromEmail = this.configService.getOrThrow<string>('SMTP_USER');

    await this.transporter.sendMail({
      from: `"${fromName}" <${fromEmail}>`,
      to,
      subject: 'Recuperación de contraseña',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; background: #f9f9f9; border-radius: 8px;">
          <h2 style="color: #333;">Hola, ${fullName}</h2>
          <p style="color: #555;">Recibimos una solicitud para restablecer la contraseña de tu cuenta.</p>
          <p style="color: #555;">Hacé clic en el botón de abajo para crear una nueva contraseña. El enlace es válido por <strong>1 hora</strong>.</p>
          <div style="text-align: center; margin: 32px 0;">
            <a href="${resetUrl}"
               style="background-color: #4361ee; color: #fff; padding: 14px 28px; border-radius: 6px; text-decoration: none; font-size: 16px;">
              Restablecer contraseña
            </a>
          </div>
          <p style="color: #888; font-size: 13px;">Si no solicitaste este cambio, podés ignorar este correo — tu contraseña seguirá siendo la misma.</p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 24px 0;" />
        </div>
      `,
    });

    this.logger.log(`📧 Email de recuperación enviado a ${to}`);
  }
}

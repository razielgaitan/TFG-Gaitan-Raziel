import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import twilio from 'twilio';

@Injectable()
export class TwilioService {
  private readonly logger = new Logger(TwilioService.name);
  private readonly client: twilio.Twilio;
  private readonly from: string;

  constructor(private readonly configService: ConfigService) {
    const accountSid =
      this.configService.getOrThrow<string>('TWILIO_ACCOUNT_SID');
    const authToken =
      this.configService.getOrThrow<string>('TWILIO_AUTH_TOKEN');
    this.from = this.configService.getOrThrow<string>('TWILIO_WHATSAPP_FROM');

    this.client = twilio(accountSid, authToken);
  }

  private toE164(phone: string): string {
    let digits = phone.replace(/\D/g, '');
    if (!digits.startsWith('54')) digits = `54${digits}`;
    if (!digits.startsWith('549')) digits = `549${digits.slice(2)}`;
    return `+${digits}`;
  }

  async sendTextMessage(to: string, text: string): Promise<void> {
    if (this.configService.get('NODE_ENV') === 'development') {
      this.logger.log(
        `[DEV] WhatsApp simulado para ${to}:\n──────────────────────\n${text}\n──────────────────────`,
      );
      return;
    }

    try {
      await this.client.messages.create({
        from: this.from,
        to: `whatsapp:${this.toE164(to)}`,
        body: text,
      });
      this.logger.log(`📤 Mensaje enviado a ${to}`);
    } catch (error: any) {
      this.logger.error(
        `Error enviando mensaje a ${to}`,
        error?.message ?? error,
      );
      throw error;
    }
  }
}

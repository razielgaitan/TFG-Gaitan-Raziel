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
        to: `whatsapp:${to}`,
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

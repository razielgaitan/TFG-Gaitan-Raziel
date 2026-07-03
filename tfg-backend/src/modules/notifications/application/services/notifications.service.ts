import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { Queue } from 'bullmq';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    @InjectQueue('whatsapp-queue') private readonly whatsappQueue: Queue,
  ) {}

  /**
   * Envía un mensaje de WhatsApp
   * @param to Número de teléfono
   * @param body El texto del mensaje
   */
  async sendWhatsApp(to: string, body: string): Promise<boolean> {
    try {
      await this.whatsappQueue.add(
        'send-message',
        {
          to,
          body,
        },
        {
          attempts: 3,
          backoff: {
            type: 'exponential',
            delay: 2000,
          },
          removeOnComplete: true,
        },
      );

      this.logger.log(`📥 Trabajo de WhatsApp encolado para ${to}`);
      return true;
    } catch (error) {
      this.logger.error('Error al encolar mensaje de WhatsApp', error);
      return false;
    }
  }
}

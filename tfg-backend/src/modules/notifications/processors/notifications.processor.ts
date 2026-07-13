import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { TwilioService } from '../application/services/twilio.service';
import { AppointmentReminderJobData } from '../notifications.types';

@Processor('whatsapp-queue')
export class NotificationsProcessor extends WorkerHost {
  private readonly logger = new Logger(NotificationsProcessor.name);

  constructor(private readonly twilioService: TwilioService) {
    super();
  }

  async process(
    job: Job<
      { to: string; body: string } | AppointmentReminderJobData,
      string,
      string
    >,
  ): Promise<string> {
    if (job.name === 'send-appointment-reminder') {
      return this.processAppointmentReminder(
        job as Job<AppointmentReminderJobData>,
      );
    }
    return this.processStageUpdate(job as Job<{ to: string; body: string }>);
  }

  private async processStageUpdate(
    job: Job<{ to: string; body: string }>,
  ): Promise<string> {
    const { to, body } = job.data;

    this.logger.log(
      `⚙️ Procesando Job #${job.id}: Enviando WhatsApp a ${to}...`,
    );

    try {
      await this.twilioService.sendTextMessage(to, body);
      this.logger.log(`✅ Job #${job.id} COMPLETADO. Mensaje enviado a ${to}`);
      return 'OK';
    } catch (error) {
      this.logger.error(`Error en Job #${job.id}`, error);
      throw error;
    }
  }

  private async processAppointmentReminder(
    job: Job<AppointmentReminderJobData>,
  ): Promise<string> {
    const {
      to,
      clientName,
      vehicleName,
      appointmentDate,
      workshopName,
      workshopAddress,
    } = job.data;

    const date = new Date(appointmentDate);
    const dateStr = date.toLocaleDateString('es-AR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
    const timeStr = date.toLocaleTimeString('es-AR', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });

    const text =
      `¡Hola ${clientName}! 🚗\n` +
      `Tu turno en *${workshopName}* está confirmado para mañana *${dateStr}* a las *${timeStr} hs*.\n\n` +
      `Te esperamos en: ${workshopAddress}\n\n` +
      `Recordá traer tu vehículo *${vehicleName}*. ¡Cualquier duda, escribinos!`;

    try {
      await this.twilioService.sendTextMessage(to, text);
      this.logger.log(`✅ Recordatorio de turno enviado a ${to}`);
      return 'OK';
    } catch (error) {
      this.logger.error(`Error enviando recordatorio de turno a ${to}`, error);
      throw error;
    }
  }
}

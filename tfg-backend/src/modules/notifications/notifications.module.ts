import { Global, Module } from '@nestjs/common';
import { NotificationsService } from './application/services/notifications.service';
import { BullModule } from '@nestjs/bullmq';
import { NotificationsProcessor } from './processors/notifications.processor';
import { TwilioService } from './application/services/twilio.service';

@Global()
@Module({
  imports: [
    BullModule.registerQueue({
      name: 'whatsapp-queue',
    }),
  ],
  providers: [NotificationsService, NotificationsProcessor, TwilioService],
  exports: [NotificationsService, TwilioService],
})
export class NotificationsModule {}

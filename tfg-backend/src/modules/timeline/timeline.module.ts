import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  TimelineEvent,
  TimelineEventSchema,
} from './schemas/timeline-event.schema';
import { TimelineService } from './application/services/timeline.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: TimelineEvent.name, schema: TimelineEventSchema },
    ]),
  ],
  providers: [TimelineService],
  exports: [TimelineService],
})
export class TimelineModule {}

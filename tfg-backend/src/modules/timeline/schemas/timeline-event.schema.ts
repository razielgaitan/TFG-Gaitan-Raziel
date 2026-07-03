import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { TipoEvento } from '../domain/enums/tipo-evento.enum';

export type TimelineEventDocument = HydratedDocument<TimelineEvent>;

@Schema({ collection: 'timeline_eventos', timestamps: false })
export class TimelineEvent {
  @Prop({ type: String, default: null })
  orden_trabajo_id!: string | null;

  @Prop({ type: String, default: null })
  presupuesto_id!: string | null;

  @Prop({ type: String, default: null })
  turno_id!: string | null;

  @Prop({ required: true, index: true })
  actor_id!: string;

  @Prop({ required: true, enum: TipoEvento })
  tipo_evento!: TipoEvento;

  @Prop({ default: false })
  es_publico!: boolean;

  @Prop({ type: Object, default: {} })
  metadata!: Record<string, any>;

  @Prop({ default: () => new Date() })
  created_at!: Date;
}

export const TimelineEventSchema = SchemaFactory.createForClass(TimelineEvent);

TimelineEventSchema.index({ orden_trabajo_id: 1 }, { sparse: true });
TimelineEventSchema.index({ presupuesto_id: 1 }, { sparse: true });
TimelineEventSchema.index({ turno_id: 1 }, { sparse: true });

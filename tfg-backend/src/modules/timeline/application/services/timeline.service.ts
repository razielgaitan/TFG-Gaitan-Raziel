import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { TimelineEvent } from '../../schemas/timeline-event.schema';
import { TipoEvento } from '../../domain/enums/tipo-evento.enum';
import { TimelineBaseParams } from '../../interfaces/timeline-base-params.interface';
import {
  PresupuestoCreadoMeta,
  PresupuestoEstadoCambiadoMeta,
  TurnoAgendadoMeta,
  OrdenCreadaMeta,
  EtapaCambiadaMeta,
  OrdenBloqueadaMeta,
  TareaEnviadaARevisionMeta,
  TareaRechazadaMeta,
  OrdenFinalizadaMeta,
  OrdenCanceladaMeta,
} from '../../interfaces/timeline-event-meta.interfaces';

@Injectable()
export class TimelineService {
  private readonly logger = new Logger(TimelineService.name);

  constructor(
    @InjectModel(TimelineEvent.name)
    private readonly model: Model<TimelineEvent>,
  ) {}

  async presupuestoCreado(
    base: TimelineBaseParams,
    meta: PresupuestoCreadoMeta,
  ): Promise<void> {
    await this.write(base, TipoEvento.PRESUPUESTO_CREADO, false, meta);
  }

  async presupuestoEstadoCambiado(
    base: TimelineBaseParams,
    meta: PresupuestoEstadoCambiadoMeta,
  ): Promise<void> {
    await this.write(base, TipoEvento.PRESUPUESTO_ESTADO_CAMBIADO, false, meta);
  }

  async turnoAgendado(
    base: TimelineBaseParams,
    meta: TurnoAgendadoMeta,
  ): Promise<void> {
    await this.write(base, TipoEvento.TURNO_AGENDADO, false, meta);
  }

  async ordenCreada(
    base: TimelineBaseParams,
    meta: OrdenCreadaMeta,
  ): Promise<void> {
    await this.write(base, TipoEvento.ORDEN_CREADA, false, meta);
  }

  async etapaCambiada(
    base: TimelineBaseParams,
    esPublico: boolean,
    meta: EtapaCambiadaMeta,
  ): Promise<void> {
    await this.write(base, TipoEvento.ETAPA_CAMBIADA, esPublico, meta);
  }

  async ordenBloqueada(
    base: TimelineBaseParams,
    meta: OrdenBloqueadaMeta,
  ): Promise<void> {
    await this.write(base, TipoEvento.ORDEN_BLOQUEADA, false, meta);
  }

  async tareaEnviadaARevision(
    base: TimelineBaseParams,
    meta: TareaEnviadaARevisionMeta,
  ): Promise<void> {
    await this.write(base, TipoEvento.TAREA_ENVIADA_A_REVISION, false, meta);
  }

  async tareaRechazada(
    base: TimelineBaseParams,
    meta: TareaRechazadaMeta,
  ): Promise<void> {
    await this.write(base, TipoEvento.TAREA_RECHAZADA, false, meta);
  }

  async ordenFinalizada(
    base: TimelineBaseParams,
    meta: OrdenFinalizadaMeta,
  ): Promise<void> {
    await this.write(base, TipoEvento.ORDEN_FINALIZADA, false, meta);
  }

  async ordenCancelada(
    base: TimelineBaseParams,
    meta: OrdenCanceladaMeta,
  ): Promise<void> {
    await this.write(base, TipoEvento.ORDEN_CANCELADA, false, meta);
  }

  async getByOrdenTrabajo(
    ordenTrabajoId: string,
    publicOnly = false,
  ): Promise<TimelineEvent[]> {
    try {
      const filter: Record<string, any> = { orden_trabajo_id: ordenTrabajoId };
      if (publicOnly) filter.es_publico = true;
      const docs = await this.model.find(filter).sort({ created_at: 1 }).lean();
      return docs.map((d) => ({
        ...d,
        _id: String(d._id),
      })) as unknown as TimelineEvent[];
    } catch (error) {
      this.logger.error('Error al obtener eventos de la orden:', error);
      return [];
    }
  }

  async deleteByOrdenTrabajo(ordenTrabajoId: string): Promise<void> {
    try {
      await this.model.deleteMany({ orden_trabajo_id: ordenTrabajoId });
    } catch (error) {
      this.logger.error(
        `Error al eliminar eventos de la orden ${ordenTrabajoId}:`,
        error,
      );
    }
  }

  private async write(
    base: TimelineBaseParams,
    tipoEvento: TipoEvento,
    esPublico: boolean,
    metadata: Record<string, any>,
  ): Promise<void> {
    try {
      await this.model.create({
        orden_trabajo_id: base.ordenTrabajoId ?? null,
        presupuesto_id: base.presupuestoId ?? null,
        turno_id: base.turnoId ?? null,
        actor_id: base.actorId,
        tipo_evento: tipoEvento,
        es_publico: esPublico,
        metadata,
      });
    } catch (error) {
      this.logger.error(`Error al registrar evento ${tipoEvento}:`, error);
    }
  }
}

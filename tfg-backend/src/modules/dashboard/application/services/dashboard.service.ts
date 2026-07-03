import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, In, Repository } from 'typeorm';
import { OrdenTrabajo } from 'src/modules/work-orders/domain/entities/orden-trabajo.entity';
import { Tarea } from 'src/modules/work-orders/domain/entities/tarea.entity';
import {
  WorkOrderStatus,
  TERMINAL_WORK_ORDER_STATUSES,
} from 'src/modules/work-orders/domain/enums/work-order-status.enum';
import { EstadoTarea } from 'src/modules/work-orders/domain/enums/estado-tarea.enum';
import { QueryOperariosDashboardDto } from '../../dto/query-operarios-dashboard.dto';

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(OrdenTrabajo)
    private readonly workOrderRepository: Repository<OrdenTrabajo>,
    @InjectRepository(Tarea)
    private readonly taskRepository: Repository<Tarea>,
  ) {}

  async getResumen() {
    const [ordenesActivas, porEtapa, porMes] = await Promise.all([
      this.workOrderRepository.count({
        where: { estado: Not(In(TERMINAL_WORK_ORDER_STATUSES)) },
      }),

      this.workOrderRepository
        .createQueryBuilder('ot')
        .select('e.id', 'etapaId')
        .addSelect('e.nombre', 'etapaNombre')
        .addSelect('e.color', 'etapaColor')
        .addSelect('COUNT(ot.id)', 'cantidad')
        .leftJoin('ot.etapa_actual', 'e')
        .where('ot.estado NOT IN (:...estados)', {
          estados: TERMINAL_WORK_ORDER_STATUSES,
        })
        .andWhere('e.id IS NOT NULL')
        .groupBy('e.id')
        .addGroupBy('e.nombre')
        .addGroupBy('e.color')
        .orderBy('cantidad', 'DESC')
        .getRawMany(),

      this.workOrderRepository
        .createQueryBuilder('ot')
        .select("TO_CHAR(ot.fecha_finalizacion, 'YYYY-MM')", 'mes')
        .addSelect('COUNT(ot.id)', 'cantidad')
        .where('ot.estado = :estado', { estado: WorkOrderStatus.FINALIZADO })
        .andWhere('ot.fecha_finalizacion IS NOT NULL')
        .groupBy('mes')
        .orderBy('mes', 'DESC')
        .getRawMany(),
    ]);

    return {
      ordenesActivas,
      ordenesActivasPorEtapa: porEtapa.map((r) => ({
        etapaId: r.etapaId,
        etapaNombre: r.etapaNombre,
        etapaColor: r.etapaColor,
        cantidad: Number(r.cantidad),
      })),
      ordenesFinalizadasPorMes: porMes.map((r) => ({
        mes: r.mes,
        cantidad: Number(r.cantidad),
      })),
    };
  }

  async getOperarios(query: QueryOperariosDashboardDto) {
    const qb = this.taskRepository
      .createQueryBuilder('t')
      .select('u.id', 'operarioId')
      .addSelect('u.nombre_completo', 'operarioNombre')
      .addSelect(
        `COUNT(*) FILTER (WHERE t.estado = '${EstadoTarea.COMPLETADA}')`,
        'aprobadas',
      )
      .addSelect(
        `COUNT(*) FILTER (WHERE t.estado = '${EstadoTarea.RECHAZADA}')`,
        'rechazadas',
      )
      .innerJoin('t.operario', 'u')
      .where('t.operario_id IS NOT NULL')
      .andWhere('t.orden_trabajo_id IS NOT NULL');

    if (query.desde) {
      qb.andWhere('t.fecha_revision >= :desde', { desde: query.desde });
    }
    if (query.hasta) {
      qb.andWhere('t.fecha_revision <= :hasta', {
        hasta: `${query.hasta} 23:59:59`,
      });
    }

    const rows = await qb
      .groupBy('u.id')
      .addGroupBy('u.nombre_completo')
      .orderBy('u.nombre_completo', 'ASC')
      .getRawMany();

    return rows.map((r) => {
      const aprobadas = Number(r.aprobadas);
      const rechazadas = Number(r.rechazadas);
      const total = aprobadas + rechazadas;
      return {
        operarioId: r.operarioId,
        operarioNombre: r.operarioNombre,
        tareasAprobadas: aprobadas,
        tareasRechazadas: rechazadas,
        total,
        porcentajeAprobacion:
          total > 0 ? Math.round((aprobadas / total) * 10000) / 100 : 0,
        porcentajeRechazo:
          total > 0 ? Math.round((rechazadas / total) * 10000) / 100 : 0,
      };
    });
  }
}

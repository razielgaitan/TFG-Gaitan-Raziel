import { Injectable } from '@nestjs/common';
import PDFDocument from 'pdfkit';
import * as QRCode from 'qrcode';
import { Response } from 'express';
import { ConfigService } from '@nestjs/config';
import { OrdenTrabajo } from '../../modules/work-orders/domain/entities/orden-trabajo.entity';
import { ElementoVehiculo } from '../../modules/work-orders/domain/enums/vehicle-item.enum';
import { Presupuesto } from '../../modules/quotes/domain/entities/presupuesto.entity';

interface EnvConfig {
  FRONTEND_URL: string;
}

// ─── Constantes de vista hoja A4 ────────────────────────────────────────────────
const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MARGIN = 30;
const BODY_W = PAGE_W - MARGIN * 2;

// Checkboxes
const VEHICLE_ITEM_LABELS: Record<ElementoVehiculo, string> = {
  [ElementoVehiculo.CRIQUE]: 'Crique',
  [ElementoVehiculo.RUEDA_AUXILIO]: 'Rueda Auxilio',
  [ElementoVehiculo.LLAVE_RUEDA]: 'Llave de Rueda',
  [ElementoVehiculo.MATAFUEGO]: 'Matafuego',
  [ElementoVehiculo.BALIZA]: 'Balizas Triángulo',
  [ElementoVehiculo.HERRAMIENTAS]: 'Herramientas',
  [ElementoVehiculo.ENCENDEDOR]: 'Encendedor',
  [ElementoVehiculo.ANTENA]: 'Antena',
  [ElementoVehiculo.PATENTES]: 'Patentes (2)',
  [ElementoVehiculo.ESPEJOS_EXT]: 'Espejos Ext.(2)',
  [ElementoVehiculo.GNC]: 'GNC',
  [ElementoVehiculo.PORTA_TABLA]: 'Porta Tabla',
  [ElementoVehiculo.CUBRE_ASIENTOS]: 'Cubre Asientos',
  [ElementoVehiculo.RADIO]: 'Radio/Stereo',
  [ElementoVehiculo.CUBRE_ALFOMBRAS]: 'Cubre Alfombras',
};

// Filas de checkboxes (orden exacto del template)
const EQUIPMENT_ROWS: ElementoVehiculo[][] = [
  [
    ElementoVehiculo.CRIQUE,
    ElementoVehiculo.RUEDA_AUXILIO,
    ElementoVehiculo.LLAVE_RUEDA,
    ElementoVehiculo.MATAFUEGO,
    ElementoVehiculo.BALIZA,
  ],
  [
    ElementoVehiculo.HERRAMIENTAS,
    ElementoVehiculo.ENCENDEDOR,
    ElementoVehiculo.ANTENA,
    ElementoVehiculo.PATENTES,
    ElementoVehiculo.ESPEJOS_EXT,
  ],
  [
    ElementoVehiculo.GNC,
    ElementoVehiculo.PORTA_TABLA,
    ElementoVehiculo.CUBRE_ASIENTOS,
    ElementoVehiculo.RADIO,
    ElementoVehiculo.CUBRE_ALFOMBRAS,
  ],
];

@Injectable()
export class PdfService {
  constructor(private configService: ConfigService<EnvConfig>) {}

  // ─── Hoja de ruta ────────────────────────────────────────────────────
  async generateTravelerSheet(order: OrdenTrabajo, res: Response) {
    const vehiculo = `${order.vehiculo.marca} ${order.vehiculo.modelo}`;
    const patente = order.vehiculo.patente;
    const today = new Date();
    const fecha = `${String(today.getDate()).padStart(2, '0')}/${String(today.getMonth() + 1).padStart(2, '0')}/${today.getFullYear()}`;
    const compania = order.compania_seguro || 'PARTICULAR';

    // La URL del QR
    const urlWebApp = `${this.configService.get('FRONTEND_URL')}/tasks/${order.id}`;

    const qrBuffer = await QRCode.toBuffer(urlWebApp, {
      width: 250,
      margin: 1,
    });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `inline; filename="Hoja_Ruta_${patente}.pdf"`,
    );

    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    doc.pipe(res);

    // Datos del vehículo
    doc.fontSize(16).font('Helvetica-Bold').text(`Vehículo: ${vehiculo}`);
    doc.moveDown(0.6);
    doc.fontSize(14).font('Helvetica').text(`Patente: ${patente}`);
    doc.moveDown(0.6);
    doc.text(`Fecha: ${fecha}`);
    doc.moveDown(0.6);
    doc.text(`Compañía: ${compania}`);
    doc.moveDown(3);

    const yPositionForQR = doc.y;
    const qrWidth = 250;
    const xPositionForQR = (doc.page.width - qrWidth) / 2;

    doc.image(qrBuffer, xPositionForQR, yPositionForQR, { width: qrWidth });

    doc.y = yPositionForQR + qrWidth + 30;

    doc.end();
  }

  // ─── Hoja Administrativa ────────────────────────────────────────────────────
  generateAdminSheet(
    order: OrdenTrabajo,
    res: Response,
    taller?: { nombre_empresa?: string } | null,
  ): void {
    const plate = order.vehiculo?.patente ?? 'SIN_PATENTE';
    const client = order.vehiculo?.cliente;
    const tenant = taller;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `inline; filename="Hoja_Administrativa_${plate}.pdf"`,
    );

    const doc = new PDFDocument({
      size: 'A4',
      margin: MARGIN,
      autoFirstPage: true,
    });
    doc.pipe(res);

    const items = new Set<string>([]);
    let y = MARGIN;

    // ── 1. HEADER ──────────────────────────────────────────────────────────────
    // Celda izquierda: nombre y subtítulo del taller
    const HDR_H = 36;
    const col1W = BODY_W * 0.4;
    const col2W = BODY_W * 0.12;
    const col3W = BODY_W - col1W - col2W;

    doc.rect(MARGIN, y, col1W, HDR_H).stroke();
    doc.rect(MARGIN + col1W, y, col2W, HDR_H).stroke();
    doc.rect(MARGIN + col1W + col2W, y, col3W, HDR_H).stroke();

    doc
      .font('Helvetica-Bold')
      .fontSize(9)
      .text(tenant?.nombre_empresa ?? 'TALLER', MARGIN + 3, y + 4, {
        width: col1W - 6,
        align: 'center',
      });
    doc
      .font('Helvetica')
      .fontSize(7)
      .text('Servicio Integral de Chapa y Pintura', MARGIN + 3, y + 16, {
        width: col1W - 6,
        align: 'center',
      });

    doc
      .font('Helvetica-Bold')
      .fontSize(22)
      .text('X', MARGIN + col1W + 2, y + 2, {
        width: col2W - 4,
        align: 'center',
      });
    doc
      .font('Helvetica')
      .fontSize(7)
      .text('ORIGINAL', MARGIN + col1W + 2, y + 24, {
        width: col2W - 4,
        align: 'center',
      });

    doc
      .font('Helvetica-Bold')
      .fontSize(12)
      .text('ORDEN DE REPARACION', MARGIN + col1W + col2W + 3, y + 4, {
        width: col3W - 6,
        align: 'center',
      });
    const orderNum = order.id.slice(0, 8).toUpperCase();
    const fecha = order.fecha_creacion
      ? new Date(order.fecha_creacion).toLocaleDateString('es-AR')
      : '';
    doc
      .font('Helvetica')
      .fontSize(8)
      .text(
        `N° ${orderNum}    Fecha: ${fecha}`,
        MARGIN + col1W + col2W + 3,
        y + 22,
        { width: col3W - 6 },
      );

    y += HDR_H;

    // ── 2. DATOS DEL VEHÍCULO / CLIENTE / SEGURO ───────────────────────────────
    const up = (v: string) => v.toUpperCase();

    const dataRows: Array<{ label: string; value: string }[]> = [
      [
        {
          label: 'VEHICULO:',
          value: up(
            `${order.vehiculo?.marca ?? ''} ${order.vehiculo?.modelo ?? ''}`.trim(),
          ),
        },
        { label: 'Dominio:', value: up(plate) },
        { label: 'Año:', value: String(order.vehiculo?.anio ?? '') },
      ],
      [
        { label: 'N° Chasis:', value: up(order.vehiculo?.numero_chasis ?? '') },
        { label: 'Color:', value: up(order.vehiculo?.color ?? '') },
        { label: 'Tipo:', value: '' },
      ],
      [
        { label: 'TITULAR:', value: up(client?.nombre_completo ?? '') },
        { label: 'Domicilio:', value: '' },
        { label: 'Cel:', value: up(client?.telefono ?? '') },
        { label: 'Cel 2:', value: up(client?.telefono_auxiliar ?? '') },
      ],
      [
        { label: 'Localidad:', value: '' },
        { label: 'CP:', value: '' },
      ],
      [
        {
          label: 'COMPAÑIA:',
          value: order.es_siniestro
            ? up(order.compania_seguro ?? '')
            : 'PARTICULAR',
        },
        { label: 'N° Siniestro:', value: '' },
        { label: 'N° PRESUPUESTO:', value: '' },
      ],
      [
        { label: 'Recibió:', value: order.creadoPor?.nombre_completo ?? '' },
        { label: 'Inspector:', value: '' },
        { label: 'N° CLEAS:', value: '' },
      ],
    ];

    const ROW_H = 15;
    for (const cells of dataRows) {
      const cellW = BODY_W / cells.length;
      for (let i = 0; i < cells.length; i++) {
        const cx = MARGIN + i * cellW;
        doc.rect(cx, y, cellW, ROW_H).stroke();
        doc
          .font('Helvetica-Bold')
          .fontSize(7)
          .text(cells[i].label, cx + 2, y + 4, { continued: true });
        doc
          .font('Helvetica')
          .fontSize(7)
          .text(' ' + cells[i].value, { width: cellW - 4 });
      }
      y += ROW_H;
    }

    // ── 3. EQUIPAMIENTO ────────────────────────────────────────────────────────
    const EQ_ROW_H = 13;
    doc.rect(MARGIN, y, BODY_W, EQ_ROW_H).stroke();
    doc
      .font('Helvetica-Bold')
      .fontSize(7)
      .text('EQUIPAMIENTO', MARGIN + 2, y + 3);
    y += EQ_ROW_H;

    const itemsPerRow = 5;
    const itemW = BODY_W / itemsPerRow;
    for (const row of EQUIPMENT_ROWS) {
      for (let i = 0; i < row.length; i++) {
        const cx = MARGIN + i * itemW;
        doc.rect(cx, y, itemW, EQ_ROW_H).stroke();
        const checked = items.has(row[i]);
        this.drawCheckbox(doc, cx + 3, y + 3, 7, checked);
        doc
          .font('Helvetica')
          .fontSize(7)
          .text(VEHICLE_ITEM_LABELS[row[i]], cx + 14, y + 3, {
            width: itemW - 16,
          });
      }
      y += EQ_ROW_H;
    }

    // Fila combustible / km
    const fuelCells = [
      {
        label: 'Combustible:',
        value:
          order.nivel_combustible != null ? `${order.nivel_combustible}` : '',
      },
      {
        label: 'KM:',
        value: order.kilometraje != null ? String(order.kilometraje) : '',
      },
      {
        label: 'Tarjeta Verde:',
        value:
          order.tarjeta_verde != null
            ? order.tarjeta_verde
              ? 'Sí'
              : 'No'
            : '',
      },
      { label: 'Otros:', value: '' },
    ];
    const fuelW = BODY_W / fuelCells.length;
    for (let i = 0; i < fuelCells.length; i++) {
      const cx = MARGIN + i * fuelW;
      doc.rect(cx, y, fuelW, ROW_H).stroke();
      doc
        .font('Helvetica-Bold')
        .fontSize(7)
        .text(fuelCells[i].label, cx + 2, y + 4, { continued: true });
      doc
        .font('Helvetica')
        .fontSize(7)
        .text(' ' + fuelCells[i].value);
    }
    y += ROW_H;

    // ── 4. OBSERVACIONES ──────────────────────────────────────────────────────
    const OBS_TITLE_H = 15;
    doc.rect(MARGIN, y, BODY_W, OBS_TITLE_H).stroke();
    doc
      .font('Helvetica-Bold')
      .fontSize(8)
      .text('OBSERVACIONES', MARGIN + 2, y + 4, {
        width: BODY_W - 4,
        align: 'center',
      });
    y += OBS_TITLE_H;

    // ── 5. FOOTER FCIA/FACT/CH ─────────────────────────────────────────────────
    const totalAvailH = PAGE_H - MARGIN - y - 8;
    const obsBoxH = Math.floor(totalAvailH * 0.5);
    const finalY = y + obsBoxH + 8;

    if (obsBoxH > 0) {
      doc.rect(MARGIN, y, BODY_W, obsBoxH).stroke();
      if (order.descripcion) {
        doc
          .font('Helvetica')
          .fontSize(7)
          .text(order.descripcion.toUpperCase(), MARGIN + 4, y + 4, {
            width: BODY_W - 8,
            height: obsBoxH - 8,
            ellipsis: true,
          });
      }
    }

    const fciaLabels = ['FCIA:', 'FACT:', 'CH:'];
    doc.font('Helvetica-Bold').fontSize(8);
    let fciaY = finalY + 4;
    for (const label of fciaLabels) {
      doc.text(label, MARGIN + 2, fciaY);
      fciaY += 16;
    }

    doc.end();
  }

  // ─── Hoja de Presupuesto ────────────────────────────────────────────────────────────

  generateQuotePdf(quote: Presupuesto, res: Response): void {
    const plate = quote.vehiculo?.patente ?? 'SIN_PATENTE';
    const client = quote.vehiculo?.cliente;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `inline; filename="Presupuesto_${quote.numero_presupuesto}.pdf"`,
    );

    const doc = new PDFDocument({ size: 'A4', margin: 0, autoFirstPage: true });
    doc.pipe(res);

    const up = (v?: string | null) => (v ?? '').toUpperCase();
    const QM = 20;
    const QBW = PAGE_W - QM * 2;

    const createdAt = quote.fecha_creacion
      ? new Date(quote.fecha_creacion)
      : new Date();
    const fmtDate = (d: Date) =>
      `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
    const fmtMoney = (n: number) =>
      `$ ${n.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

    const normStr = (s: string) =>
      s
        .toLowerCase()
        .trim()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');

    const jobs: {
      sectionName: string;
      partName: string;
      taskTypeName: string;
    }[] = [];
    const jobLookup = new Map<string, Map<string, Set<string>>>();
    for (const job of jobs) {
      const sk = normStr(job.sectionName);
      const pk = normStr(job.partName);
      const tk = normStr(job.taskTypeName);
      if (!jobLookup.has(sk)) jobLookup.set(sk, new Map());
      const sm = jobLookup.get(sk)!;
      if (!sm.has(pk)) sm.set(pk, new Set());
      sm.get(pk)!.add(tk);
    }

    const TASK_COLS = [
      { label: 'Desar.', key: 'desar' },
      { label: 'Camb.', key: 'camb' },
      { label: 'Rep.', key: 'rep' },
      { label: 'Pint.', key: 'pint' },
    ];

    const isChecked = (
      section: string,
      part: string,
      taskKey: string,
    ): boolean => {
      const sMap = jobLookup.get(normStr(section));
      if (!sMap) return false;
      const tSet = sMap.get(normStr(part));
      if (!tSet) return false;
      for (const t of tSet) {
        if (t.startsWith(taskKey)) return true;
      }
      return false;
    };

    const drawX = (cx: number, cy: number, w: number, h: number) => {
      const p = 1.5;
      doc
        .save()
        .lineWidth(0.7)
        .moveTo(cx + p, cy + p)
        .lineTo(cx + w - p, cy + h - p)
        .stroke()
        .moveTo(cx + w - p, cy + p)
        .lineTo(cx + p, cy + h - p)
        .stroke()
        .restore();
    };

    const ST_H = 11;
    const SH_H = 9;
    const DR_H = 10;
    const COL_GAP = 4;
    const COL_W = (QBW - COL_GAP) / 2;
    const COL_R_X = QM + COL_W + COL_GAP;
    const COL_NAME_W = Math.round(COL_W * 0.6);
    const COL_TASK_W = (COL_W - COL_NAME_W) / 4;

    const drawJobSection = (
      x: number,
      startY: number,
      colW: number,
      nameW: number,
      taskW: number,
      sectionTitle: string,
      partsList: string[],
    ): number => {
      let sy = startY;
      doc.rect(x, sy, colW, ST_H).stroke();
      doc
        .font('Helvetica-Bold')
        .fontSize(6.5)
        .text(sectionTitle, x + 2, sy + 2, {
          width: colW - 4,
          align: 'center',
          lineBreak: false,
        });
      sy += ST_H;
      doc.rect(x, sy, nameW, SH_H).stroke();
      for (let i = 0; i < TASK_COLS.length; i++) {
        const tx = x + nameW + i * taskW;
        doc.rect(tx, sy, taskW, SH_H).stroke();
        doc
          .font('Helvetica-Bold')
          .fontSize(5.5)
          .text(TASK_COLS[i].label, tx + 1, sy + 1.5, {
            width: taskW - 2,
            align: 'center',
            lineBreak: false,
          });
      }
      sy += SH_H;
      for (let idx = 0; idx < partsList.length; idx++) {
        const pn = partsList[idx];
        doc.rect(x, sy, nameW, DR_H).stroke();
        doc
          .font('Helvetica')
          .fontSize(5.5)
          .text(`${idx + 1} ${pn}`, x + 2, sy + 2, {
            width: nameW - 3,
            lineBreak: false,
          });
        for (let i = 0; i < TASK_COLS.length; i++) {
          const tx = x + nameW + i * taskW;
          doc.rect(tx, sy, taskW, DR_H).stroke();
          if (isChecked(sectionTitle, pn, TASK_COLS[i].key)) {
            drawX(tx, sy, taskW, DR_H);
          }
        }
        sy += DR_H;
      }
      return sy;
    };

    const LEFT_SECTIONS = [
      {
        title: 'PARTE DELANTERA',
        parts: [
          'Paragolpe',
          'Panel de frente',
          'Rejilla de radiador',
          'Guardabarro derecho',
          'Pasarueda derecho',
          'Guardabarro Izquierdo',
          'Pasarueda izquierda',
          'Faro derecho',
          'Farito derecho',
          'Faro Izquierdo',
          'Farito izquierdo',
          'Capot',
          'Torpedo',
          'Parante parabrisas',
          'Par/Crit/Mold/Burl.',
        ],
      },
      {
        title: 'PARTE TRASERA',
        parts: [
          'Paragolpe',
          'Panel',
          'Tapa baul',
          'Piso Baul',
          'Lun/Crit/Mold/Burl.',
          'Guardabarro derecho',
          'Pasarueda derecho',
          'Guardabarro izquierdo',
          'Pasarueda izquierda',
          'Faro derecho',
          'Faro Izquierdo',
          'Techo',
        ],
      },
    ];

    const RIGHT_SECTIONS = [
      {
        title: 'LATERAL DERECHO',
        parts: [
          'Puerta Delantera DIF',
          'Puerta Delantera. Crist/Mol.',
          'Puerta Trasera',
          'Puerta Tras. Crist/Mo',
          'Panel',
          'Parante Delantero',
          'Parante Centro',
          'Parante Trasero',
          'Zocalo',
        ],
      },
      {
        title: 'LATERAL IZQUIERDO',
        parts: [
          'Puerta Delantera',
          'Puerta Del. Crist/Mol',
          'Puerta Trasera',
          'Puerta Tra. Crist/Mol',
          'Panel',
          'Parante Delantero',
          'Parante Centro',
          'Parante Trasero',
          'Zocalo',
        ],
      },
      {
        title: 'COMPACTO',
        parts: [
          'Larguero Derecho',
          'Larguero Izquierdo',
          'Travesaño Delantero',
          'Travesaño Tras.',
          'Falso Chasis',
        ],
      },
      {
        title: 'OTROS',
        parts: [
          'Motor',
          'Mecánica',
          'Electricidad',
          'Tren Delantero',
          'Tren Trasero',
          'Tapicería',
          'Interior',
        ],
      },
    ];

    let y = QM;

    const HDR_H = 36;
    y += HDR_H;

    const DR2_H = 13;
    type DataCell = { label: string; value: string; w: number };
    const drawDataRow = (cells: DataCell[]) => {
      let cx = QM;
      for (const cell of cells) {
        doc.rect(cx, y, cell.w, DR2_H).stroke();
        doc
          .font('Helvetica-Bold')
          .fontSize(6)
          .text(cell.label, cx + 2, y + 3.5, {
            continued: true,
            lineBreak: false,
          });
        doc
          .font('Helvetica')
          .fontSize(6)
          .text(' ' + cell.value, { lineBreak: false });
        cx += cell.w;
      }
      y += DR2_H;
    };

    drawDataRow([
      {
        label: 'VEHICULO:',
        value: up(
          `${quote.vehiculo?.marca ?? ''} ${quote.vehiculo?.modelo ?? ''}`,
        ),
        w: QBW * 0.38,
      },
      { label: 'DOMINIO:', value: up(plate), w: QBW * 0.22 },
      {
        label: 'AÑO:',
        value: up(String(quote.vehiculo?.anio ?? '')),
        w: QBW * 0.14,
      },
      {
        label: 'COLOR:',
        value: up(quote.vehiculo?.color ?? ''),
        w: QBW * 0.26,
      },
    ]);
    drawDataRow([
      {
        label: 'N° CHASIS:',
        value: up(quote.vehiculo?.numero_chasis ?? ''),
        w: QBW * 0.5,
      },
      { label: 'TIPO:', value: '', w: QBW * 0.5 },
    ]);
    drawDataRow([
      {
        label: 'TITULAR:',
        value: up(client?.nombre_completo ?? ''),
        w: QBW * 0.35,
      },
      { label: 'DOMICILIO:', value: up(client?.domicilio ?? ''), w: QBW * 0.2 },
      { label: 'CEL:', value: up(client?.telefono ?? ''), w: QBW * 0.23 },
      {
        label: 'CEL. 2:',
        value: up(client?.telefono_auxiliar ?? ''),
        w: QBW * 0.22,
      },
    ]);
    drawDataRow([
      {
        label: 'LOCALIDAD:',
        value: up(client?.localidad ?? ''),
        w: QBW * 0.75,
      },
      { label: 'CP:', value: '', w: QBW * 0.25 },
    ]);
    drawDataRow([
      {
        label: 'COMPAÑIA:',
        value: quote.es_siniestro
          ? up(quote.compania_seguro ?? '')
          : 'PARTICULAR',
        w: QBW * 0.32,
      },
      {
        label: 'N° SINIESTRO:',
        value: up(quote.numero_siniestro ?? ''),
        w: QBW * 0.23,
      },
      {
        label: 'N° PRESUPUESTO:',
        value: up(quote.numero_presupuesto),
        w: QBW * 0.25,
      },
      {
        label: 'PLAZO DE VALIDEZ:',
        value: quote.plazo_validez ? `${quote.plazo_validez} días` : '',
        w: QBW * 0.2,
      },
    ]);
    drawDataRow([
      {
        label: 'PRESUPUESTÓ:',
        value: up(quote.creadoPor?.nombre_completo ?? ''),
        w: QBW * 0.37,
      },
      { label: 'INSPECTOR:', value: '', w: QBW * 0.25 },
      { label: 'FECHA:', value: up(fmtDate(createdAt)), w: QBW * 0.2 },
      {
        label: 'N° CLEAS:',
        value: up(quote.numero_cleas ?? ''),
        w: QBW * 0.18,
      },
    ]);

    y += 6;
    const JTH = 12;
    doc.rect(QM, y, QBW, JTH).stroke();
    doc
      .font('Helvetica-Bold')
      .fontSize(7.5)
      .text('DETALLE MANO DE OBRA', QM + 2, y + 2, {
        width: QBW - 4,
        align: 'center',
        lineBreak: false,
      });
    y += JTH;

    const allJobSections = [...LEFT_SECTIONS, ...RIGHT_SECTIONS].filter((sec) =>
      sec.parts.some((pn) =>
        TASK_COLS.some((col) => isChecked(sec.title, pn, col.key)),
      ),
    );
    const mid = Math.ceil(allJobSections.length / 2);
    const leftSecs = allJobSections.slice(0, mid);
    const rightSecs = allJobSections.slice(mid);
    const yJobStart = y;
    let yL = yJobStart;
    let yR = yJobStart;
    for (const sec of leftSecs) {
      yL = drawJobSection(
        QM,
        yL,
        COL_W,
        COL_NAME_W,
        COL_TASK_W,
        sec.title,
        sec.parts,
      );
    }
    for (const sec of rightSecs) {
      yR = drawJobSection(
        COL_R_X,
        yR,
        COL_W,
        COL_NAME_W,
        COL_TASK_W,
        sec.title,
        sec.parts,
      );
    }
    y = Math.max(yL, yR) + 4;

    const laborBody = Number(quote.mo_chapa) || 0;
    const laborMech = Number(quote.mo_mecanica) || 0;
    const paint = Number(quote.pintura) || 0;
    const spareParts = Number(quote.repuestos) || 0;
    const misc = Number(quote.varios) || 0;
    const grandTotal = laborBody + laborMech + paint + spareParts + misc;

    const totRows = [
      { label: 'M.O. Chapa: $', value: fmtMoney(laborBody) },
      { label: 'M.O. Mecánica: $', value: fmtMoney(laborMech) },
      { label: 'Pintura: $', value: fmtMoney(paint) },
      { label: 'Repuestos: $', value: fmtMoney(spareParts) },
      { label: 'Varios: $', value: fmtMoney(misc) },
    ];
    const TROW_H = 12;
    const TTOT_H = 14;
    const totSectionH = totRows.length * TROW_H + TTOT_H;
    const NOTE_W = QBW * 0.5;
    const TOT_X = QM + NOTE_W + 3;
    const TOT_W = QBW - NOTE_W - 3;
    const TOT_LBL_W = TOT_W * 0.56;
    const TOT_VAL_W = TOT_W - TOT_LBL_W;

    doc.rect(QM, y, NOTE_W, totSectionH).stroke();
    doc
      .font('Helvetica')
      .fontSize(6.5)
      .text(
        'Todo Imprevisto se cotiza por separado\nESTE PRESUPUESTO NO ES VÁLIDO PARA JUICIO',
        QM + 4,
        y + totSectionH / 2 - 16,
        { width: NOTE_W - 8, align: 'center' },
      );

    let ty = y;
    for (const row of totRows) {
      doc.rect(TOT_X, ty, TOT_LBL_W, TROW_H).stroke();
      doc.rect(TOT_X + TOT_LBL_W, ty, TOT_VAL_W, TROW_H).stroke();
      doc
        .font('Helvetica-Bold')
        .fontSize(7)
        .text(row.label, TOT_X + 2, ty + 3, {
          width: TOT_LBL_W - 4,
          lineBreak: false,
        });
      doc
        .font('Helvetica')
        .fontSize(7)
        .text(row.value, TOT_X + TOT_LBL_W + 2, ty + 3, {
          width: TOT_VAL_W - 4,
          align: 'right',
          lineBreak: false,
        });
      ty += TROW_H;
    }
    doc.rect(TOT_X, ty, TOT_LBL_W, TTOT_H).stroke();
    doc.rect(TOT_X + TOT_LBL_W, ty, TOT_VAL_W, TTOT_H).stroke();
    doc
      .font('Helvetica-Bold')
      .fontSize(8)
      .text('IMPORTE TOTAL: $', TOT_X + 2, ty + 3, {
        width: TOT_LBL_W - 4,
        lineBreak: false,
      });
    doc
      .font('Helvetica-Bold')
      .fontSize(8)
      .text(fmtMoney(grandTotal), TOT_X + TOT_LBL_W + 2, ty + 3, {
        width: TOT_VAL_W - 4,
        align: 'right',
        lineBreak: false,
      });

    y += totSectionH + 3;

    const OBS_LABEL_H = 11;
    doc.rect(QM, y, QBW, OBS_LABEL_H).stroke();
    doc
      .font('Helvetica-Bold')
      .fontSize(7)
      .text('OBSERVACIONES:', QM + 3, y + 2, { lineBreak: false });
    y += OBS_LABEL_H;
    const obsH = Math.min(40, Math.max(20, PAGE_H - QM - y - 5));
    doc.rect(QM, y, QBW, obsH).stroke();
    if (quote.observaciones) {
      doc
        .font('Helvetica')
        .fontSize(6.5)
        .text(quote.observaciones, QM + 3, y + 3, {
          width: QBW - 6,
          height: obsH - 6,
          ellipsis: true,
        });
    }

    doc.end();
  }

  // ─── Helpers privados ───────────────────────────────────────────────────────

  /**
   * Dibuja un checkbox con primitivas PDFKit.
   * checked=true → cuadrado relleno; checked=false → solo borde.
   */
  private drawCheckbox(
    doc: InstanceType<typeof PDFDocument>,
    x: number,
    y: number,
    size: number,
    checked: boolean,
  ): void {
    doc.save();
    doc.rect(x, y, size, size).stroke();
    if (checked) {
      doc
        .moveTo(x + 1, y + 1)
        .lineTo(x + size - 1, y + size - 1)
        .stroke('black');
      doc
        .moveTo(x + size - 1, y + 1)
        .lineTo(x + 1, y + size - 1)
        .stroke('black');
    }
    doc.restore();
  }
}

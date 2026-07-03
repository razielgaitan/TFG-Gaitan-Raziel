/** Configuración de jornada laboral del taller. Se usa para calcular tiempos hábiles. */
export interface WorkShopSchedule {
  /** Hora de inicio de la jornada (0-23). Por defecto: 8 */
  workDayStart?: number;
  /** Hora de fin de la jornada (1-24). Por defecto: 18 */
  workDayEnd?: number;
  /** Días laborables (0=Dom … 6=Sáb). Por defecto: [1,2,3,4,5] */
  workingDays?: number[];
}

export class BusinessHoursUtil {
  private static readonly DEFAULT_WORK_START = 8;
  private static readonly DEFAULT_WORK_END = 18;
  private static readonly DEFAULT_WORKING_DAYS = [1, 2, 3, 4, 5];

  /**
   * Calcula los segundos hábiles transcurridos entre dos fechas.
   * Respeta la jornada configurada por el taller; si no hay configuración
   * usa los valores por defecto: L-V 08:00-18:00.
   * Complejidad: O(días).
   */
  static calculateSeconds(
    start: Date,
    end: Date,
    schedule?: WorkShopSchedule,
  ): number {
    if (end <= start) return 0;

    const WS = schedule?.workDayStart ?? BusinessHoursUtil.DEFAULT_WORK_START;
    const WE = schedule?.workDayEnd ?? BusinessHoursUtil.DEFAULT_WORK_END;
    const workDays =
      schedule?.workingDays ?? BusinessHoursUtil.DEFAULT_WORKING_DAYS;

    let totalSeconds = 0;
    const cursor = new Date(start);

    while (cursor < end) {
      const dayOfWeek = cursor.getDay();

      if (workDays.includes(dayOfWeek)) {
        const dayStart = new Date(cursor);
        dayStart.setHours(WS, 0, 0, 0);
        const dayEnd = new Date(cursor);
        dayEnd.setHours(WE, 0, 0, 0);

        const windowStart = cursor < dayStart ? dayStart : cursor;
        const windowEnd = end < dayEnd ? end : dayEnd;

        if (windowEnd > windowStart) {
          totalSeconds += (windowEnd.getTime() - windowStart.getTime()) / 1000;
        }
      }

      cursor.setDate(cursor.getDate() + 1);
      cursor.setHours(0, 0, 0, 0);
    }

    return Math.round(totalSeconds);
  }

  /**
   * Devuelve true si la fecha cae en un día laborable y dentro del horario
   * configurado para el taller.
   */
  static isWithinBusinessHours(
    date: Date,
    schedule?: WorkShopSchedule,
  ): boolean {
    const WS = schedule?.workDayStart ?? BusinessHoursUtil.DEFAULT_WORK_START;
    const WE = schedule?.workDayEnd ?? BusinessHoursUtil.DEFAULT_WORK_END;
    const workDays =
      schedule?.workingDays ?? BusinessHoursUtil.DEFAULT_WORKING_DAYS;

    const day = date.getDay();
    const timeInMinutes = date.getHours() * 60 + date.getMinutes();

    return (
      workDays.includes(day) &&
      timeInMinutes >= WS * 60 &&
      timeInMinutes < WE * 60
    );
  }

  /**
   * Devuelve true si la fecha cae en un día laborable, sin importar la hora.
   * Usar cuando solo se conoce la fecha del turno pero no la hora.
   */
  static isWorkingDay(date: Date, schedule?: WorkShopSchedule): boolean {
    const workDays =
      schedule?.workingDays ?? BusinessHoursUtil.DEFAULT_WORKING_DAYS;
    return workDays.includes(date.getDay());
  }

  /**
   * Detecta si el front envió solo una fecha sin hora.
   */
  static isDateOnly(date: Date, explicitFlag?: boolean): boolean {
    if (explicitFlag) return true;
    const ARGENTINA_UTC_OFFSET = 3; // UTC-3, sin DST
    const localHours = (date.getUTCHours() + 24 - ARGENTINA_UTC_OFFSET) % 24;
    return (
      localHours === 0 &&
      date.getUTCMinutes() === 0 &&
      date.getUTCSeconds() === 0
    );
  }
}

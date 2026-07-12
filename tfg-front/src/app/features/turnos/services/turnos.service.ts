import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Appointment, AppointmentListResponse, CreateTurnoDto, UpdateTurnoDto } from '../models/turnos.model';
import { environment } from '../../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class TurnosService {
  private http   = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/appointments`;

  getAppointments(params: { fechaDesde: string; fechaHasta: string }): Observable<AppointmentListResponse> {
    const httpParams = new HttpParams()
      .set('desde', params.fechaDesde)
      .set('hasta', params.fechaHasta);
    return this.http.get<AppointmentListResponse>(this.apiUrl, { params: httpParams });
  }

  create(dto: CreateTurnoDto): Observable<Appointment> {
    return this.http.post<Appointment>(this.apiUrl, dto);
  }

  update(id: string, dto: UpdateTurnoDto): Observable<Appointment> {
    return this.http.patch<Appointment>(`${this.apiUrl}/${id}`, dto);
  }

  cancel(id: string, observaciones?: string): Observable<Appointment> {
    const body: { observaciones?: string } = {};
    if (observaciones?.trim()) body.observaciones = observaciones.trim();
    return this.http.patch<Appointment>(`${this.apiUrl}/${id}/cancel`, body);
  }
}

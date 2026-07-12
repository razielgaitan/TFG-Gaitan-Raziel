import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { buildHttpParams } from '../../../core/utils/http-params.util';
import { environment } from '../../../../environments/environment';
import {
  CreateQuoteDto,
  CreateQuotePartDto,
  MatrizPresupuestoResponse,
  PaginatedQuotesResponse,
  Quote,
  QuoteFoto,
  QuoteStatus,
  SetQuoteTareasDto,
  UpdateQuoteDto,
  UpdateQuotePartDto,
  UpdateQuoteStatusDto,
} from '../models/quote.model';

@Injectable({
  providedIn: 'root',
})
export class QuotesService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/quotes`;

  getQuotes(query?: {
    status?: QuoteStatus;
    vehicleId?: string;
    search?: string;
    fechaDesde?: string;
    fechaHasta?: string;
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'ASC' | 'DESC';
  }): Observable<PaginatedQuotesResponse> {
    const params = buildHttpParams({
      estado:     query?.status,
      vehicleId:  query?.vehicleId,
      search:     query?.search,
      fechaDesde: query?.fechaDesde,
      fechaHasta: query?.fechaHasta,
      page:       query?.page,
      limit:      query?.limit,
      sortBy:     query?.sortBy,
      sortOrder:  query?.sortOrder,
    });
    return this.http.get<PaginatedQuotesResponse>(this.apiUrl, { params });
  }

  getById(id: string): Observable<Quote> {
    return this.http.get<Quote>(`${this.apiUrl}/${id}`);
  }

  create(dto: CreateQuoteDto): Observable<Quote> {
    return this.http.post<Quote>(this.apiUrl, dto);
  }

  update(id: string, dto: UpdateQuoteDto): Observable<Quote> {
    return this.http.patch<Quote>(`${this.apiUrl}/${id}`, dto);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  changeStatus(id: string, dto: UpdateQuoteStatusDto): Observable<Quote> {
    return this.http.patch<Quote>(`${this.apiUrl}/${id}/status`, dto);
  }

  getTareas(id: string): Observable<{ pieza_id: string; tipo_tarea_id: string }[]> {
    return this.http.get<{ pieza_id: string; tipo_tarea_id: string }[]>(`${this.apiUrl}/${id}/tareas`);
  }

  setTareas(id: string, dto: SetQuoteTareasDto): Observable<Quote> {
    return this.http.post<Quote>(`${this.apiUrl}/${id}/tareas`, dto);
  }

  addPart(quoteId: string, dto: CreateQuotePartDto): Observable<Quote> {
    return this.http.post<Quote>(`${this.apiUrl}/${quoteId}/repuestos`, dto);
  }

  updatePart(quoteId: string, partId: string, dto: UpdateQuotePartDto): Observable<Quote> {
    return this.http.patch<Quote>(`${this.apiUrl}/${quoteId}/repuestos/${partId}`, dto);
  }

  deletePart(quoteId: string, partId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${quoteId}/repuestos/${partId}`);
  }

  getFotos(id: string): Observable<QuoteFoto[]> {
    return this.http.get<QuoteFoto[]>(`${this.apiUrl}/${id}/fotos`);
  }

  deleteFoto(quoteId: string, fotoId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${quoteId}/fotos/${fotoId}`);
  }

  uploadFotoTemp(file: File): Observable<{ tempKey: string; url: string }> {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<{ tempKey: string; url: string }>(`${this.apiUrl}/fotos/upload-temp`, form);
  }

  getMatrizPresupuesto(): Observable<MatrizPresupuestoResponse> {
    return this.http.get<MatrizPresupuestoResponse>(`${this.apiUrl}/matriz-presupuesto`);
  }

  downloadPdf(id: string): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/${id}/pdf`, { responseType: 'blob' }).pipe(
      tap((blob) => {
        const url = URL.createObjectURL(blob);
        window.open(url, '_blank');
      }),
    );
  }
}

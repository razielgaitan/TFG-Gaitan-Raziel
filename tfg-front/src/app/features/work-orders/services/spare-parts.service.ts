import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { buildHttpParams } from '../../../core/utils/http-params.util';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { PartStatus } from '../models/work-order.model';
import {
  RepuestosPage,
  GetRepuestosDto,
  CreateRepuestoDto,
  UpdateRepuestoDto,
  Repuesto,
} from '../../spare-parts/models/repuesto.model';
import { environment } from '../../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class SparePartsService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/spare-parts`;

  getAll(filters?: GetRepuestosDto): Observable<RepuestosPage> {
    const params = buildHttpParams({
      search: filters?.search,
      categoria_id: filters?.categoria_id,
      estado: filters?.estado,
      page: filters?.page,
      limit: filters?.limit,
      sortBy: filters?.sortBy,
      sortOrder: filters?.sortOrder,
    });
    return this.http.get<RepuestosPage>(this.apiUrl, { params });
  }

  getCategories(): Observable<{ value: string; label: string }[]> {
    return this.http.get<string[]>(`${this.apiUrl}/categories`).pipe(
      map(cats => cats.map(c => ({ value: c, label: c })))
    );
  }

  createRepuesto(dto: CreateRepuestoDto): Observable<Repuesto> {
    return this.http.post<Repuesto>(this.apiUrl, dto);
  }

  getRepuestoById(id: string): Observable<Repuesto> {
    return this.http.get<Repuesto>(`${this.apiUrl}/${id}`);
  }

  updateRepuesto(id: string, dto: UpdateRepuestoDto): Observable<Repuesto> {
    return this.http.patch<Repuesto>(`${this.apiUrl}/${id}`, dto);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  getByWorkOrder(workOrderId: string): Observable<Repuesto[]> {
    return this.http.get<Repuesto[]>(`${environment.apiUrl}/work-orders/${workOrderId}/repuestos`);
  }

  exportExcel(filters?: Pick<GetRepuestosDto, 'search' | 'estado' | 'categoria_id' | 'sortBy' | 'sortOrder'>): Observable<HttpResponse<Blob>> {
    let params = new HttpParams();
    if (filters?.search) params = params.set('search', filters.search);
    if (filters?.categoria_id) params = params.set('categoria_id', filters.categoria_id);
    if (filters?.estado) params = params.set('estado', filters.estado);
    if (filters?.sortBy) params = params.set('sortBy', filters.sortBy);
    if (filters?.sortOrder) params = params.set('sortOrder', filters.sortOrder);
    return this.http.get(`${this.apiUrl}/export`, {
      params,
      responseType: 'blob',
      observe: 'response',
    });
  }
}

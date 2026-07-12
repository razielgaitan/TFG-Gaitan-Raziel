import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Vehicle, VehicleQueryParams, UpdateVehicleDto } from '../models/vehicle.model';
import { environment } from '../../../../environments/environment';
import { PaginatedResponse } from '../../../core/models/pagination.model';
import { buildHttpParams } from '../../../core/utils/http-params.util';

export type { PaginatedResponse };

@Injectable({ providedIn: 'root' })
export class VehiclesService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/vehicles`;

  getAll(params?: VehicleQueryParams): Observable<PaginatedResponse<Vehicle>> {
    const httpParams = buildHttpParams({
      page:      params?.page,
      limit:     params?.limit,
      sortBy:    params?.sortBy,
      sortOrder: params?.sortOrder,
      search:    params?.search,
    });

    return this.http.get<PaginatedResponse<Vehicle>>(this.apiUrl, { params: httpParams });
  }

  update(id: string, dto: UpdateVehicleDto): Observable<Vehicle> {
    return this.http.patch<Vehicle>(`${this.apiUrl}/${id}`, dto);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}

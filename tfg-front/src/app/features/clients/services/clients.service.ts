import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Client, CreateClientDto, UpdateClientDto, ClientWorkOrder, ClientQueryParams } from '../models/client.model';
import { environment } from '../../../../environments/environment';
import { PaginatedResponse } from '../../../core/models/pagination.model';
import { buildHttpParams } from '../../../core/utils/http-params.util';

@Injectable({ providedIn: 'root' })
export class ClientsService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/clients`;

  getClients(params?: ClientQueryParams): Observable<PaginatedResponse<Client>> {
    const httpParams = buildHttpParams({
      page:      params?.page,
      limit:     params?.limit,
      sortBy:    params?.sortBy,
      sortOrder: params?.sortOrder,
      search:    params?.search,
    });

    return this.http.get<PaginatedResponse<Client>>(this.apiUrl, { params: httpParams });
  }

  getClientById(id: string): Observable<Client> {
    return this.http.get<Client>(`${this.apiUrl}/${id}`);
  }

  createClient(dto: CreateClientDto): Observable<Client> {
    return this.http.post<Client>(this.apiUrl, dto);
  }

  updateClient(id: string, dto: UpdateClientDto): Observable<Client> {
    return this.http.patch<Client>(`${this.apiUrl}/${id}`, dto);
  }

  deleteClient(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  getClientWorkOrders(id: string): Observable<ClientWorkOrder[]> {
    return this.http.get<ClientWorkOrder[]>(`${this.apiUrl}/${id}/work-orders`);
  }
}

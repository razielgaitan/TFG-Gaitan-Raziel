import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map, tap } from 'rxjs/operators';
import { ClientOption, CreateVehicleDto, CreateWorkOrderDto, FromQuoteData, KanbanColumn, WorkOrderTimelineEvent, UpdateWorkOrderDto, UpdateWorkOrderStatusDto, VehicleResponse, WorkOrder, WorkOrderStage, SetWorkOrderJobsDto, InspeccionFinal } from '../models/work-order.model';
import { TareaOrden } from '../../tasks/models/tarea-orden.model';
import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class WorkOrdersService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/work-orders`;
  private vehiclesUrl = `${environment.apiUrl}/vehicles`;
  private clientsUrl = `${environment.apiUrl}/clients`;
  private stagesUrl = `${environment.apiUrl}/stages`;

  getOrders(): Observable<WorkOrder[]> {
    return this.http.get<WorkOrder[]>(this.apiUrl);
  }

  getStatuses(): Observable<string[]> {
    return this.http.get<string[]>(`${this.apiUrl}/statuses`);
  }

  getCompletedOrders(): Observable<WorkOrder[]> {
    return this.http.get<WorkOrder[]>(`${this.apiUrl}/completed`);
  }

  printTravelerSheet(id: string): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/${id}/traveler-sheet`, { responseType: 'blob' }).pipe(
      tap((blob) => { window.open(URL.createObjectURL(blob), '_blank'); })
    );
  }

  printAdminSheet(id: string): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/${id}/admin-sheet`, { responseType: 'blob' }).pipe(
      tap((blob) => { window.open(URL.createObjectURL(blob), '_blank'); })
    );
  }

  createOrder(data: CreateWorkOrderDto): Observable<WorkOrder> {
    return this.http.post<WorkOrder>(this.apiUrl, data);
  }

  getPendingQuote(vehiculoId: string): Observable<{ presupuesto: FromQuoteData | null }> {
    return this.http.get<{ presupuesto: FromQuoteData | null }>(`${this.apiUrl}/pending-quote/${vehiculoId}`);
  }

  getAllVehicles(): Observable<VehicleResponse[]> {
    return this.http.get<{ data: VehicleResponse[] }>(this.vehiclesUrl).pipe(
      map(res => res.data)
    );
  }

  searchClients(query: string): Observable<ClientOption[]> {
    const params = new HttpParams().set('search', query);
    return this.http.get<ClientOption[]>(this.clientsUrl, { params });
  }

  createVehicle(dto: CreateVehicleDto): Observable<VehicleResponse> {
    return this.http.post<VehicleResponse>(this.vehiclesUrl, dto);
  }

  getKanbanBoard(): Observable<KanbanColumn[]> {
    return this.http.get<KanbanColumn[]>(`${this.apiUrl}/kanban`);
  }

  changeStage(
    orderId: string,
    targetStageId: string,
    options?: { note?: string; file?: File; locationId?: string }
  ): Observable<WorkOrder> {
    const formData = new FormData();
    formData.append('targetStageId', targetStageId);
    if (options?.note) formData.append('note', options.note);
    if (options?.file) formData.append('file', options.file);
    if (options?.locationId) formData.append('locationId', options.locationId);
    return this.http.patch<WorkOrder>(`${this.apiUrl}/${orderId}/stage`, formData);
  }

  finalizeOrder(orderId: string, exitMileage?: number): Observable<WorkOrder> {
    const body: { exitMileage?: number } = {};
    if (exitMileage != null) body.exitMileage = exitMileage;
    return this.http.patch<WorkOrder>(`${this.apiUrl}/${orderId}/close`, body);
  }

  getOrderById(id: string): Observable<WorkOrder> {
    return this.http.get<WorkOrder>(`${this.apiUrl}/${id}`);
  }

  getAllStages(): Observable<WorkOrderStage[]> {
    return this.http.get<WorkOrderStage[]>(this.stagesUrl);
  }

  addNote(orderId: string, note: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/${orderId}/notes`, { text: note });
  }

  getTimeline(orderId: string): Observable<WorkOrderTimelineEvent[]> {
    return this.http.get<WorkOrderTimelineEvent[]>(`${this.apiUrl}/${orderId}/timeline`);
  }

  uploadPhoto(orderId: string, file: File, taskId?: string): Observable<{ message: string; status: string }> {
    const formData = new FormData();
    formData.append('file', file);
    if (taskId) formData.append('taskId', taskId);
    return this.http.post<{ message: string; status: string }>(`${this.apiUrl}/${orderId}/photos`, formData);
  }

  updateOrder(id: string, data: UpdateWorkOrderDto): Observable<WorkOrder> {
    return this.http.patch<WorkOrder>(`${this.apiUrl}/${id}`, data);
  }

  deleteOrder(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  updateOrderLocation(orderId: string, locationId: string): Observable<WorkOrder> {
    return this.http.patch<WorkOrder>(`${this.apiUrl}/${orderId}/location`, { locationId });
  }

  assignOperator(workOrderId: string, operatorId: string): Observable<any> {
    return this.http.patch<any>(`${this.apiUrl}/${workOrderId}/assign-operator`, { operatorId });
  }

  assignOperatorToTask(taskId: string, operatorId: string | null): Observable<any> {
    return this.http.patch<any>(`${this.apiUrl}/tasks/${taskId}/assign`, { operatorId });
  }

  getTareasOrden(ordenId: string): Observable<TareaOrden[]> {
    return this.http.get<TareaOrden[]>(`${this.apiUrl}/${ordenId}/tasks`);
  }

  cambiarEstadoTarea(taskId: string, estado: string, opts?: { comentario?: string; motivo_rechazo?: string }): Observable<void> {
    const body: Record<string, string> = { estado };
    if (opts?.comentario)      body['comentario']      = opts.comentario;
    if (opts?.motivo_rechazo)  body['motivo_rechazo']  = opts.motivo_rechazo;
    return this.http.patch<void>(`${this.apiUrl}/tasks/${taskId}/status`, body);
  }

  changeStatus(orderId: string, dto: UpdateWorkOrderStatusDto): Observable<WorkOrder> {
    return this.http.patch<WorkOrder>(`${this.apiUrl}/${orderId}/status`, dto);
  }

  getJobMatrix(orderId: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/${orderId}/jobs`);
  }

  setJobs(orderId: string, dto: SetWorkOrderJobsDto): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/${orderId}/jobs`, dto);
  }

  getInspection(ordenId: string): Observable<InspeccionFinal> {
    return this.http.get<InspeccionFinal>(`${this.apiUrl}/${ordenId}/inspection`);
  }

  resolveInspectionPoint(
    ordenId: string,
    configId: string,
    dto: { resultado: string; nota?: string },
  ): Observable<void> {
    return this.http.patch<void>(`${this.apiUrl}/${ordenId}/inspection/points/${configId}`, dto);
  }
}

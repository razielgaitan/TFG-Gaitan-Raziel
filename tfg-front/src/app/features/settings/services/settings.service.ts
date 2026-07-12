import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Stage, CreateStageDto, UpdateStageDto, ReorderStagesDto, Location, CreateLocationDto, UpdateLocationDto, InspectionPoint, CreateInspectionPointDto, UpdateInspectionPointDto } from '../models/settings.model';

@Injectable({
  providedIn: 'root'
})
export class SettingsService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/settings`;

  createStage(dto: CreateStageDto): Observable<Stage> {
    return this.http.post<Stage>(`${this.apiUrl}/stages`, dto);
  }

  updateStage(id: string, dto: UpdateStageDto): Observable<Stage> {
    return this.http.patch<Stage>(`${this.apiUrl}/stages/${id}`, dto);
  }

  deleteStage(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/stages/${id}`);
  }

  reorderStages(dto: ReorderStagesDto): Observable<Stage[]> {
    return this.http.patch<Stage[]>(`${this.apiUrl}/stages/reorder`, dto);
  }

  getLocations(): Observable<Location[]> {
    return this.http.get<Location[]>(`${this.apiUrl}/ubicaciones`);
  }

  createLocation(dto: CreateLocationDto): Observable<Location> {
    return this.http.post<Location>(`${this.apiUrl}/ubicaciones`, dto);
  }

  updateLocation(id: string, dto: UpdateLocationDto): Observable<Location> {
    return this.http.patch<Location>(`${this.apiUrl}/ubicaciones/${id}`, dto);
  }

  deleteLocation(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/ubicaciones/${id}`);
  }

  getInspectionPoints(): Observable<InspectionPoint[]> {
    return this.http.get<InspectionPoint[]>(`${this.apiUrl}/inspection-points`);
  }

  createInspectionPoint(dto: CreateInspectionPointDto): Observable<InspectionPoint> {
    return this.http.post<InspectionPoint>(`${this.apiUrl}/inspection-points`, dto);
  }

  updateInspectionPoint(id: string, dto: UpdateInspectionPointDto): Observable<InspectionPoint> {
    return this.http.patch<InspectionPoint>(`${this.apiUrl}/inspection-points/${id}`, dto);
  }

  deleteInspectionPoint(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/inspection-points/${id}`);
  }
}
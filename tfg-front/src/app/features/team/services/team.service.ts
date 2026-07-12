import { HttpClient, HttpParams } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { CreateEmployeeDto, Employee } from "../models/team.model";
import { environment } from "../../../../environments/environment";
import { UserRole } from "../../../core/enums/user-role.enum";

@Injectable({
  providedIn: 'root'
})
export class TeamService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/team`;

  getEmployees(): Observable<Employee[]> {
    return this.http.get<Employee[]>(this.apiUrl);
  }

  getOperators(): Observable<Employee[]> {
    return this.http.get<Employee[]>(`${this.apiUrl}/operators`);
  }

  getEligibleReceivers(): Observable<Employee[]> {
    const params = new HttpParams()
      .append('roles', UserRole.DUENO)
      .append('roles', UserRole.ADMINISTRADOR);
    return this.http.get<Employee[]>(this.apiUrl, { params });
  }

  getStageManagers(): Observable<Employee[]> {
    const params = new HttpParams()
      .append('roles', UserRole.DUENO)
      .append('roles', UserRole.JEFE_TALLER)
      .append('roles', UserRole.ENCARGADO_AREA);
    return this.http.get<Employee[]>(this.apiUrl, { params });
  }

  createEmployee(employee: CreateEmployeeDto): Observable<Employee> {
    return this.http.post<Employee>(this.apiUrl, employee);
  }

  updateEmployee(id: string, employee: Partial<Record<string, unknown>>): Observable<Employee> {
    return this.http.patch<Employee>(`${this.apiUrl}/${id}`, employee);
  }

  toggleStatus(id: string): Observable<Employee> {
    return this.http.patch<Employee>(`${this.apiUrl}/${id}/toggle-status`, {});
  }

  deleteEmployee(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

}
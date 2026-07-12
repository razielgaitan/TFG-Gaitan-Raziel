import { inject, Injectable } from "@angular/core";
import { TrackingResponse } from "../models/tracking.model";
import { Observable } from "rxjs";
import { environment } from "../../../../environments/environment";
import { HttpClient } from "@angular/common/http";

@Injectable({
  providedIn: 'root'
})
export class TrackingService {
    private http = inject(HttpClient);
    private trackingUrl = `${environment.apiUrl}/tracking`;

    getPublicTracking(orderId: string): Observable<TrackingResponse> {
        return this.http.get<TrackingResponse>(`${this.trackingUrl}/${orderId}`);
    }
}

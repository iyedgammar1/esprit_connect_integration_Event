import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api-response.model';
import { DashboardResponse } from '../models/monitoring.models';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly base = `${environment.apiUrl}/dashboard`;
  constructor(private http: HttpClient) {}
  load(): Observable<DashboardResponse> { return this.http.get<ApiResponse<DashboardResponse>>(this.base).pipe(map(r => r.data)); }
}

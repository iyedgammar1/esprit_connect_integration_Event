import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { MENTORING_API_URL, MENTORING_WS_URL, MENTORING_ICE_SERVERS } from '../mentoring.constants';
import { ApiResponse } from '../models/api-response.model';
import { DashboardResponse } from '../models/monitoring.models';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly base = `${MENTORING_API_URL}/dashboard`;
  constructor(private http: HttpClient) {}
  load(): Observable<DashboardResponse> { return this.http.get<ApiResponse<DashboardResponse>>(this.base).pipe(map(r => r.data)); }
}

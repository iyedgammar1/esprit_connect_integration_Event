import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { MENTORING_API_URL, MENTORING_WS_URL, MENTORING_ICE_SERVERS } from '../mentoring.constants';
import { ApiResponse } from '../models/api-response.model';
import { UserInteractionRequest, UserInteractionResponse } from '../models/monitoring.models';

@Injectable({ providedIn: 'root' })
export class UserInteractionService {
  private readonly base = `${MENTORING_API_URL}/interactions`;

  constructor(private http: HttpClient) {}

  getMine(): Observable<UserInteractionResponse[]> {
    return this.http.get<ApiResponse<UserInteractionResponse[]>>(this.base).pipe(map(r => r.data));
  }

  record(payload: UserInteractionRequest): Observable<UserInteractionResponse> {
    return this.http.post<ApiResponse<UserInteractionResponse>>(this.base, payload).pipe(map(r => r.data));
  }
}

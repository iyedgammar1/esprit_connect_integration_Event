import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { MENTORING_API_URL, MENTORING_WS_URL, MENTORING_ICE_SERVERS } from '../mentoring.constants';
import { ApiResponse } from '../models/api-response.model';
import { ScheduleInvitationRequest, ScheduleInvitationResponse } from '../models/monitoring.models';

@Injectable({ providedIn: 'root' })
export class ScheduleInvitationService {
  private readonly base = `${MENTORING_API_URL}/schedule-invitations`;

  constructor(private http: HttpClient) {}

  create(payload: ScheduleInvitationRequest): Observable<ScheduleInvitationResponse> {
    return this.http.post<ApiResponse<ScheduleInvitationResponse>>(this.base, payload).pipe(map(r => r.data));
  }

  mySent(): Observable<ScheduleInvitationResponse[]> {
    return this.http.get<ApiResponse<ScheduleInvitationResponse[]>>(`${this.base}/sent`).pipe(map(r => r.data));
  }

  myReceived(): Observable<ScheduleInvitationResponse[]> {
    return this.http.get<ApiResponse<ScheduleInvitationResponse[]>>(`${this.base}/received`).pipe(map(r => r.data));
  }

  sentByUser(userId: number): Observable<ScheduleInvitationResponse[]> {
    return this.http.get<ApiResponse<ScheduleInvitationResponse[]>>(`${this.base}/sent/${userId}`).pipe(map(r => r.data));
  }

  receivedByUser(userId: number): Observable<ScheduleInvitationResponse[]> {
    return this.http.get<ApiResponse<ScheduleInvitationResponse[]>>(`${this.base}/received/${userId}`).pipe(map(r => r.data));
  }

  findById(id: number): Observable<ScheduleInvitationResponse> {
    return this.http.get<ApiResponse<ScheduleInvitationResponse>>(`${this.base}/${id}`).pipe(map(r => r.data));
  }

  cancel(id: number): Observable<ScheduleInvitationResponse> {
    return this.http.patch<ApiResponse<ScheduleInvitationResponse>>(`${this.base}/${id}/cancel`, {}).pipe(map(r => r.data));
  }

  accept(id: number): Observable<ScheduleInvitationResponse> {
    return this.http.patch<ApiResponse<ScheduleInvitationResponse>>(`${this.base}/${id}/accept`, {}).pipe(map(r => r.data));
  }

  decline(id: number): Observable<ScheduleInvitationResponse> {
    return this.http.patch<ApiResponse<ScheduleInvitationResponse>>(`${this.base}/${id}/decline`, {}).pipe(map(r => r.data));
  }
}

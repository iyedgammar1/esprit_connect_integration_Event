import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { MENTORING_API_URL, MENTORING_WS_URL, MENTORING_ICE_SERVERS } from '../mentoring.constants';
import { ApiResponse } from '../models/api-response.model';
import { MentorshipRequestPayload, MentorshipRequestResponse } from '../models/monitoring.models';

@Injectable({ providedIn: 'root' })
export class MentorshipRequestService {
  private readonly base = `${MENTORING_API_URL}/requests`;
  constructor(private http: HttpClient) {}
  getAll(): Observable<MentorshipRequestResponse[]> { return this.http.get<ApiResponse<MentorshipRequestResponse[]>>(this.base).pipe(map(r => r.data)); }
  getSent(userId: number): Observable<MentorshipRequestResponse[]> { return this.http.get<ApiResponse<MentorshipRequestResponse[]>>(`${this.base}/sent/${userId}`).pipe(map(r => r.data)); }
  getReceived(userId: number): Observable<MentorshipRequestResponse[]> { return this.http.get<ApiResponse<MentorshipRequestResponse[]>>(`${this.base}/received/${userId}`).pipe(map(r => r.data)); }
  create(payload: MentorshipRequestPayload): Observable<MentorshipRequestResponse> { return this.http.post<ApiResponse<MentorshipRequestResponse>>(this.base, payload).pipe(map(r => r.data)); }
  follow(mentorProfileId: number): Observable<MentorshipRequestResponse> { return this.http.post<ApiResponse<MentorshipRequestResponse>>(`${this.base}/follow/${mentorProfileId}`, {}).pipe(map(r => r.data)); }
  update(id: number, payload: MentorshipRequestPayload): Observable<MentorshipRequestResponse> { return this.http.put<ApiResponse<MentorshipRequestResponse>>(`${this.base}/${id}`, payload).pipe(map(r => r.data)); }
  delete(id: number): Observable<void> { return this.http.delete<ApiResponse<void>>(`${this.base}/${id}`).pipe(map(() => void 0)); }
}

import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { MENTORING_API_URL, MENTORING_WS_URL, MENTORING_ICE_SERVERS } from '../mentoring.constants';
import { ApiResponse } from '../models/api-response.model';
import { MentoringSettingsRequest, MentoringSettingsResponse } from '../models/monitoring.models';

@Injectable({ providedIn: 'root' })
export class SettingsService {
  private readonly base = `${MENTORING_API_URL}/settings`;
  constructor(private http: HttpClient) {}

  getAll(): Observable<MentoringSettingsResponse[]> {
    return this.http.get<ApiResponse<MentoringSettingsResponse[]>>(this.base).pipe(map(r => r.data));
  }

  /** Returns the current user's settings (creates defaults server-side if none exist). Never 404. */
  getCurrent(): Observable<MentoringSettingsResponse> {
    return this.http.get<ApiResponse<MentoringSettingsResponse>>(`${this.base}/current`).pipe(map(r => r.data));
  }

  getByUser(userId: number): Observable<MentoringSettingsResponse> {
    return this.http.get<ApiResponse<MentoringSettingsResponse>>(`${this.base}/user/${userId}`).pipe(map(r => r.data));
  }

  create(payload: MentoringSettingsRequest): Observable<MentoringSettingsResponse> {
    return this.http.post<ApiResponse<MentoringSettingsResponse>>(this.base, payload).pipe(map(r => r.data));
  }

  update(id: number, payload: MentoringSettingsRequest): Observable<MentoringSettingsResponse> {
    return this.http.put<ApiResponse<MentoringSettingsResponse>>(`${this.base}/${id}`, payload).pipe(map(r => r.data));
  }

  /** Creates or updates all settings for the current user (upsert). */
  upsertCurrent(payload: MentoringSettingsRequest): Observable<MentoringSettingsResponse> {
    return this.http.put<ApiResponse<MentoringSettingsResponse>>(`${this.base}/current`, payload).pipe(map(r => r.data));
  }

  /** Updates only the mentee limit for the current user. */
  updateMenteeLimit(maxMentees: number): Observable<MentoringSettingsResponse> {
    return this.http.patch<ApiResponse<MentoringSettingsResponse>>(`${this.base}/current/mentee-limit`, { maxMentees }).pipe(map(r => r.data));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.base}/${id}`).pipe(map(() => void 0));
  }
}

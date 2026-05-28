import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { MENTORING_API_URL, MENTORING_WS_URL, MENTORING_ICE_SERVERS } from '../mentoring.constants';
import { ApiResponse } from '../models/api-response.model';
import {
  AiCoachRequest,
  AiCoachResponse,
  MessageModerationRequest,
  MessageModerationResponse
} from '../models/monitoring.models';

@Injectable({ providedIn: 'root' })
export class StudentAiAssistantService {
  private readonly base = `${MENTORING_API_URL}/ai`;

  constructor(private http: HttpClient) {}

  coach(payload: AiCoachRequest): Observable<AiCoachResponse> {
    return this.http
      .post<ApiResponse<AiCoachResponse>>(`${this.base}/coach`, payload)
      .pipe(map(response => response.data));
  }

  moderate(payload: MessageModerationRequest): Observable<MessageModerationResponse> {
    return this.http
      .post<ApiResponse<MessageModerationResponse>>(`${this.base}/moderation/check`, payload)
      .pipe(map(response => response.data));
  }
}

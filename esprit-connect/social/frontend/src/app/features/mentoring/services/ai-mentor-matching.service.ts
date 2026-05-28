import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { MENTORING_API_URL, MENTORING_WS_URL, MENTORING_ICE_SERVERS } from '../mentoring.constants';
import { ApiResponse } from '../models/api-response.model';
import { AiMentorMatchesResponse } from '../models/monitoring.models';

@Injectable({ providedIn: 'root' })
export class AiMentorMatchingService {
  private readonly base = `${MENTORING_API_URL}/mentoring/ai-matches`;

  constructor(private http: HttpClient) {}

  getMatches(limit = 5): Observable<AiMentorMatchesResponse> {
    const params = new HttpParams().set('limit', String(limit));
    return this.http
      .get<ApiResponse<AiMentorMatchesResponse>>(this.base, { params })
      .pipe(map(response => response.data));
  }
}

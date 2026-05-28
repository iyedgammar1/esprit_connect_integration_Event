import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { MENTORING_API_URL, MENTORING_WS_URL, MENTORING_ICE_SERVERS } from '../mentoring.constants';
import { ApiResponse } from '../models/api-response.model';
import { MatchingScoreRequest, MatchingScoreResponse, MentorProfileResponse } from '../models/monitoring.models';

@Injectable({ providedIn: 'root' })
export class MatchingScoreService {
  private readonly base = `${MENTORING_API_URL}/matching`;

  constructor(private http: HttpClient) {}

  getScores(): Observable<MatchingScoreResponse[]> {
    return this.http.get<ApiResponse<MatchingScoreResponse[]>>(`${this.base}/scores`).pipe(map(r => r.data));
  }

  getRecommendations(): Observable<MentorProfileResponse[]> {
    return this.http.get<ApiResponse<MentorProfileResponse[]>>(`${this.base}/recommendations`).pipe(map(r => r.data));
  }

  saveScore(payload: MatchingScoreRequest): Observable<MatchingScoreResponse> {
    return this.http.post<ApiResponse<MatchingScoreResponse>>(`${this.base}/scores`, payload).pipe(map(r => r.data));
  }

  recalculate(): Observable<void> {
    return this.http.post<ApiResponse<void>>(`${this.base}/recalculate`, {}).pipe(map(() => void 0));
  }
}

import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api-response.model';
import { AiMentorMatchesResponse } from '../models/monitoring.models';

@Injectable({ providedIn: 'root' })
export class AiMentorMatchingService {
  private readonly base = `${environment.apiUrl}/mentoring/ai-matches`;

  constructor(private http: HttpClient) {}

  getMatches(limit = 5): Observable<AiMentorMatchesResponse> {
    const params = new HttpParams().set('limit', String(limit));
    return this.http
      .get<ApiResponse<AiMentorMatchesResponse>>(this.base, { params })
      .pipe(map(response => response.data));
  }
}

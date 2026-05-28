import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { MENTORING_API_URL, MENTORING_WS_URL, MENTORING_ICE_SERVERS } from '../mentoring.constants';
import { ApiResponse } from '../models/api-response.model';
import { VideoCallEndRequest, VideoCallRequest, VideoCallResponse } from '../models/monitoring.models';

@Injectable({ providedIn: 'root' })
export class VideoCallService {
  private readonly base = `${MENTORING_API_URL}/video-calls`;

  constructor(private http: HttpClient) {}

  getHistory(page = 0, size = 50): Observable<VideoCallResponse[]> {
    return this.http.get<ApiResponse<VideoCallResponse[]>>(this.base, {
      params: this.pageParams(page, size)
    }).pipe(map(r => r.data));
  }

  getHistoryWithContact(contactUserId: number, page = 0, size = 50): Observable<VideoCallResponse[]> {
    return this.http.get<ApiResponse<VideoCallResponse[]>>(`${this.base}/contacts/${contactUserId}`, {
      params: this.pageParams(page, size)
    }).pipe(map(r => r.data));
  }

  getById(id: number): Observable<VideoCallResponse> {
    return this.http.get<ApiResponse<VideoCallResponse>>(`${this.base}/${id}`).pipe(map(r => r.data));
  }

  start(payload: VideoCallRequest): Observable<VideoCallResponse> {
    return this.http.post<ApiResponse<VideoCallResponse>>(this.base, payload).pipe(map(r => r.data));
  }

  join(id: number): Observable<VideoCallResponse> {
    return this.http.patch<ApiResponse<VideoCallResponse>>(`${this.base}/${id}/join`, {}).pipe(map(r => r.data));
  }

  end(id: number, payload: VideoCallEndRequest): Observable<VideoCallResponse> {
    return this.http.patch<ApiResponse<VideoCallResponse>>(`${this.base}/${id}/end`, payload).pipe(map(r => r.data));
  }

  cancel(id: number): Observable<VideoCallResponse> {
    return this.http.patch<ApiResponse<VideoCallResponse>>(`${this.base}/${id}/cancel`, {}).pipe(map(r => r.data));
  }

  private pageParams(page: number, size: number): HttpParams {
    return new HttpParams()
      .set('page', String(page))
      .set('size', String(size));
  }
}

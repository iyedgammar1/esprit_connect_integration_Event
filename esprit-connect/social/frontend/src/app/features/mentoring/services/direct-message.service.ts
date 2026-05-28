import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { MENTORING_API_URL, MENTORING_WS_URL, MENTORING_ICE_SERVERS } from '../mentoring.constants';
import { ApiResponse } from '../models/api-response.model';
import { DirectConversationResponse, DirectMessageRequest, DirectMessageResponse } from '../models/monitoring.models';

@Injectable({ providedIn: 'root' })
export class DirectMessageService {
  private readonly base = `${MENTORING_API_URL}/direct-messages`;

  constructor(private http: HttpClient) {}

  getConversations(page = 0, size = 50): Observable<DirectConversationResponse[]> {
    return this.http.get<ApiResponse<DirectConversationResponse[]>>(`${this.base}/conversations`, {
      params: this.pageParams(page, size)
    }).pipe(map(r => r.data));
  }

  getMessagesWithContact(contactUserId: number, page = 0, size = 50): Observable<DirectMessageResponse[]> {
    return this.http.get<ApiResponse<DirectMessageResponse[]>>(`${this.base}/contacts/${contactUserId}`, {
      params: this.pageParams(page, size)
    }).pipe(map(r => r.data));
  }

  send(payload: DirectMessageRequest): Observable<DirectMessageResponse> {
    return this.http.post<ApiResponse<DirectMessageResponse>>(this.base, payload).pipe(map(r => r.data));
  }

  update(id: number, body: string): Observable<DirectMessageResponse> {
    return this.http.patch<ApiResponse<DirectMessageResponse>>(`${this.base}/${id}`, { body }).pipe(map(r => r.data));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.base}/${id}`).pipe(map(() => void 0));
  }

  downloadAttachment(id: number): Observable<Blob> {
    return this.http.get(`${this.base}/${id}/attachment`, { responseType: 'blob' });
  }

  private pageParams(page: number, size: number): HttpParams {
    return new HttpParams()
      .set('page', String(page))
      .set('size', String(size));
  }
}

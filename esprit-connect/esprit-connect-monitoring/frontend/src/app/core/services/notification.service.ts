import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api-response.model';
import { NotificationResponse } from '../models/monitoring.models';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly base = `${environment.apiUrl}/notifications`;

  constructor(private http: HttpClient) {}

  getMine(page = 0, size = 50): Observable<NotificationResponse[]> {
    return this.http.get<ApiResponse<NotificationResponse[]>>(this.base, {
      params: new HttpParams().set('page', String(page)).set('size', String(size))
    }).pipe(map(response => response.data));
  }

  unreadCount(): Observable<number> {
    return this.http.get<ApiResponse<number>>(`${this.base}/unread-count`).pipe(map(response => response.data));
  }

  markAsRead(id: number): Observable<NotificationResponse> {
    return this.http.patch<ApiResponse<NotificationResponse>>(`${this.base}/${id}/read`, {}).pipe(map(response => response.data));
  }

  markAllAsRead(): Observable<void> {
    return this.http.patch<ApiResponse<void>>(`${this.base}/read-all`, {}).pipe(map(response => response.data));
  }

  acceptFollow(id: number): Observable<NotificationResponse> {
    return this.http.patch<ApiResponse<NotificationResponse>>(`${this.base}/${id}/follow/accept`, {}).pipe(map(response => response.data));
  }

  declineFollow(id: number): Observable<NotificationResponse> {
    return this.http.patch<ApiResponse<NotificationResponse>>(`${this.base}/${id}/follow/decline`, {}).pipe(map(response => response.data));
  }
}

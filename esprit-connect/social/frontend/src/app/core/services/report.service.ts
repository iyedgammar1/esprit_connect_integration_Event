import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Report } from '../models/auth.model';
import { PageResponse } from '../models/post.model';

@Injectable({ providedIn: 'root' })
export class ReportService {
  private readonly API = 'http://localhost:8082/api';

  constructor(private http: HttpClient) {}

  reportPost(postId: number, reason: string, description?: string): Observable<Report> {
    return this.http.post<Report>(`${this.API}/posts/${postId}/report`, { reason, description });
  }

  // Admin
  getPendingReports(page = 0, size = 20): Observable<PageResponse<Report>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PageResponse<Report>>(`${this.API}/admin/reports`, { params });
  }

  getAllReports(page = 0, size = 20): Observable<PageResponse<Report>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PageResponse<Report>>(`${this.API}/admin/reports/all`, { params });
  }

  resolveReport(reportId: number, status: string): Observable<Report> {
    const params = new HttpParams().set('status', status);
    return this.http.patch<Report>(`${this.API}/admin/reports/${reportId}/resolve`, {}, { params });
  }
}

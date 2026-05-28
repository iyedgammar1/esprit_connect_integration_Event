import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import type { PageResponse } from '../models/page.model';
import type { PendingRegistrations, UserRegistrationStats } from '../models/registration-stats.model';
import type { AccountStatus, UserAdmin } from '../models/user-admin.model';

@Injectable({ providedIn: 'root' })
export class UserAdminService {
  private http = inject(HttpClient);

  getStats(): Observable<UserRegistrationStats> {
    return this.http.get<UserRegistrationStats>(`${environment.apiUrl}/users/stats`);
  }

  getPendingRegistrations(): Observable<PendingRegistrations> {
    return this.http.get<PendingRegistrations>(`${environment.apiUrl}/users/pending-registrations`);
  }

  list(page = 0, size = 10, status?: AccountStatus): Observable<PageResponse<UserAdmin>> {
    if (status === 'PENDING_ADMIN_REVIEW') {
      return this.listPendingRequests(page, size);
    }
    let params = new HttpParams().set('page', page).set('size', size);
    if (status) {
      params = params.set('status', status);
    }
    return this.http.get<PageResponse<UserAdmin>>(`${environment.apiUrl}/users`, { params });
  }

  listPendingRequests(page = 0, size = 10): Observable<PageResponse<UserAdmin>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PageResponse<UserAdmin>>(`${environment.apiUrl}/registration-requests`, {
      params,
    });
  }

  getById(id: number): Observable<UserAdmin> {
    return this.http.get<UserAdmin>(`${environment.apiUrl}/users/${id}`);
  }

  getPendingRequestById(id: number): Observable<UserAdmin> {
    return this.http.get<UserAdmin>(`${environment.apiUrl}/registration-requests/${id}`);
  }

  updateStatus(id: number, status: AccountStatus): Observable<UserAdmin> {
    return this.http.patch<UserAdmin>(`${environment.apiUrl}/users/${id}/status`, { status });
  }

  delete(id: number): Observable<{ message: string; timestamp: string }> {
    return this.http.delete<{ message: string; timestamp: string }>(
      `${environment.apiUrl}/users/${id}`,
    );
  }

  approve(id: number, pendingRequest = false): Observable<UserAdmin> {
    const base = pendingRequest ? 'registration-requests' : 'users';
    return this.http.post<UserAdmin>(`${environment.apiUrl}/${base}/${id}/approve`, {});
  }

  reject(id: number, pendingRequest = false): Observable<UserAdmin> {
    const base = pendingRequest ? 'registration-requests' : 'users';
    return this.http.post<UserAdmin>(`${environment.apiUrl}/${base}/${id}/reject`, {});
  }
}

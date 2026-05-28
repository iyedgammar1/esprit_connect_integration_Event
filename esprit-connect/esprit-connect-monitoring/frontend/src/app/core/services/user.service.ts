import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api-response.model';
import { AppUserRequest, AppUserResponse } from '../models/monitoring.models';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly base = `${environment.apiUrl}/users`;
  constructor(private http: HttpClient) {}
  getAll(): Observable<AppUserResponse[]> { return this.http.get<ApiResponse<AppUserResponse[]>>(this.base).pipe(map(r => r.data)); }
  getCurrent(): Observable<AppUserResponse> { return this.http.get<ApiResponse<AppUserResponse>>(`${this.base}/current`).pipe(map(r => r.data)); }
  getById(id: number): Observable<AppUserResponse> { return this.http.get<ApiResponse<AppUserResponse>>(`${this.base}/${id}`).pipe(map(r => r.data)); }
  create(payload: AppUserRequest): Observable<AppUserResponse> { return this.http.post<ApiResponse<AppUserResponse>>(this.base, payload).pipe(map(r => r.data)); }
  update(id: number, payload: AppUserRequest): Observable<AppUserResponse> { return this.http.put<ApiResponse<AppUserResponse>>(`${this.base}/${id}`, payload).pipe(map(r => r.data)); }
  delete(id: number): Observable<void> { return this.http.delete<ApiResponse<void>>(`${this.base}/${id}`).pipe(map(() => void 0)); }
}

import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api-response.model';
import { MentorProfileRequest, MentorProfileResponse } from '../models/monitoring.models';

@Injectable({ providedIn: 'root' })
export class MentorProfileService {
  private readonly base = `${environment.apiUrl}/mentor-profiles`;
  constructor(private http: HttpClient) {}
  getAll(): Observable<MentorProfileResponse[]> { return this.http.get<ApiResponse<MentorProfileResponse[]>>(this.base).pipe(map(r => r.data)); }
  getSuggested(): Observable<MentorProfileResponse[]> { return this.http.get<ApiResponse<MentorProfileResponse[]>>(`${this.base}/suggested`).pipe(map(r => r.data)); }
  getByCurrentLocation(): Observable<MentorProfileResponse[]> { return this.http.get<ApiResponse<MentorProfileResponse[]>>(`${this.base}/my-location`).pipe(map(r => r.data)); }
  getMine(): Observable<MentorProfileResponse> { return this.http.get<ApiResponse<MentorProfileResponse>>(`${this.base}/me`).pipe(map(r => r.data)); }
  getById(id: number): Observable<MentorProfileResponse> { return this.http.get<ApiResponse<MentorProfileResponse>>(`${this.base}/${id}`).pipe(map(r => r.data)); }
  create(payload: MentorProfileRequest): Observable<MentorProfileResponse> { return this.http.post<ApiResponse<MentorProfileResponse>>(this.base, payload).pipe(map(r => r.data)); }
  update(id: number, payload: MentorProfileRequest): Observable<MentorProfileResponse> { return this.http.put<ApiResponse<MentorProfileResponse>>(`${this.base}/${id}`, payload).pipe(map(r => r.data)); }
  delete(id: number): Observable<void> { return this.http.delete<ApiResponse<void>>(`${this.base}/${id}`).pipe(map(() => void 0)); }
}

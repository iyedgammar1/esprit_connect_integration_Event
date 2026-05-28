import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface FollowStatus {
  following: boolean;
  followersCount: number;
  followingCount?: number;
}

@Injectable({ providedIn: 'root' })
export class FollowService {
  private readonly base = 'http://localhost:8082/api/users';

  constructor(private http: HttpClient) {}

  toggle(userId: number): Observable<FollowStatus> {
    return this.http.post<FollowStatus>(`${this.base}/${userId}/follow`, {});
  }

  getStatus(userId: number): Observable<FollowStatus> {
    return this.http.get<FollowStatus>(`${this.base}/${userId}/follow`);
  }
}

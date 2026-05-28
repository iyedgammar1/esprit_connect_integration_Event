import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { PageResponse } from '../models/post.model';
import { UserProfile } from '../models/user.model';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly API = 'http://localhost:8082/api/users';

  constructor(private http: HttpClient) {}

  getUsers(page = 0, size = 12): Observable<PageResponse<UserProfile>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PageResponse<UserProfile>>(this.API, { params });
  }

  getProfile(id: number): Observable<UserProfile> {
    return this.http.get<UserProfile>(`${this.API}/${id}`);
  }

  searchUsers(q: string, page = 0, size = 10): Observable<PageResponse<UserProfile>> {
    const params = new HttpParams().set('q', q).set('page', page).set('size', size);
    return this.http.get<PageResponse<UserProfile>>(`${this.API}/search`, { params });
  }
}

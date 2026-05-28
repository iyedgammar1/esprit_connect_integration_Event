import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import type { Profile, UpdateProfileRequest } from '../models/profile.model';

@Injectable({ providedIn: 'root' })
export class ProfileService {
  private http = inject(HttpClient);

  getCurrent(): Observable<Profile> {
    return this.http.get<Profile>(`${environment.apiUrl}/me/profile`);
  }

  update(body: UpdateProfileRequest): Observable<Profile> {
    return this.http.put<Profile>(`${environment.apiUrl}/me/profile`, body);
  }
}

import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface LinkedInRegistrationDraft {
  providerId: string;
  email: string;
  firstName: string;
  lastName: string;
  pictureUrl: string | null;
}

@Injectable({ providedIn: 'root' })
export class LinkedInRegistrationDraftService {
  private http = inject(HttpClient);

  fetchDraft(token: string): Observable<LinkedInRegistrationDraft> {
    const params = new HttpParams().set('token', token);
    return this.http.get<LinkedInRegistrationDraft>(
      `${environment.apiUrl}/auth/linkedin/registration-draft`,
      { params },
    );
  }
}

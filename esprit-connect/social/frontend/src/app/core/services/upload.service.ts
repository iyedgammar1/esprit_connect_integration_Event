import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface UploadResponse {
  url: string;
  type: string;
}

@Injectable({ providedIn: 'root' })
export class UploadService {
  private readonly API = 'http://localhost:8082/api/upload';

  constructor(private http: HttpClient) {}

  upload(file: File): Observable<UploadResponse> {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<UploadResponse>(this.API, form);
  }
}

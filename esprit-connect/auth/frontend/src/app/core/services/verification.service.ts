import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import type { StudentCardVerifyApiResponse } from '../models/student-card-verification.model';

@Injectable({ providedIn: 'root' })
export class VerificationService {
  private http = inject(HttpClient);

  /**
   * Server-side verification of student card photos (OCR + rules).
   * Returns a short-lived token to attach to registration.
   */
  verifyStudentCard(
    frontImageDataUrl: string,
    backImageDataUrl: string,
    frontOcrText: string,
    backOcrText: string,
  ): Observable<StudentCardVerifyApiResponse> {
    const form = new FormData();
    form.append('front', this.dataUrlToBlob(frontImageDataUrl), 'card-front.jpg');
    form.append('back', this.dataUrlToBlob(backImageDataUrl), 'card-back.jpg');
    form.append('frontText', frontOcrText);
    form.append('backText', backOcrText);
    return this.http.post<StudentCardVerifyApiResponse>(
      `${environment.apiUrl}/verification/student-card`,
      form,
    );
  }

  private dataUrlToBlob(dataUrl: string): Blob {
    const [header, base64] = dataUrl.split(',');
    const mime = header.match(/:(.*?);/)?.[1] ?? 'image/jpeg';
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: mime });
  }
}

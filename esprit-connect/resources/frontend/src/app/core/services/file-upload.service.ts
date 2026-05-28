import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface UploadResult {
  url: string;
  originalName: string;
  storedName: string;
  size: string;
  type: string;
  /** Présent uniquement pour les PDF — couverture générée à partir de la 1ère page */
  coverUrl?: string;
}

@Injectable({ providedIn: 'root' })
export class FileUploadService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/files`;

  upload(file: File): Observable<UploadResult> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<UploadResult>(`${this.base}/upload`, formData);
  }

  /** Retourne une icône emoji selon l'extension */
  iconFor(type: string): string {
    switch (type?.toUpperCase()) {
      case 'PDF':  return '📄';
      case 'DOC':
      case 'DOCX': return '📝';
      case 'PPT':
      case 'PPTX': return '📊';
      case 'XLS':
      case 'XLSX': return '📈';
      case 'TXT':  return '📃';
      default:     return '📁';
    }
  }

  /** Formate la taille en Ko / Mo */
  formatSize(bytes: string | number): string {
    const n = Number(bytes);
    if (n < 1024) return `${n} o`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} Ko`;
    return `${(n / (1024 * 1024)).toFixed(1)} Mo`;
  }
}

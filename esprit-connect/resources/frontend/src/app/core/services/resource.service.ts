import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type ResourceStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface ResourceDto {
  id: number;
  title: string;
  description: string;
  documentUrl: string;
  coverImageUrl?: string | null;
  itemCount: number;
  status: ResourceStatus;
  adminNote?: string | null;
  authorName?: string;
  authorEmail?: string;
  authorRole?: string;
  processedByName?: string | null;
  processedAt?: string | null;
  createdAt: string;
  parentId?: number | null;
  /** True si c'est un dossier (pas de documentUrl). */
  isFolder?: boolean;
}

export interface SpringPage<T> {
  content: T[];
  totalElements: number;
}

export interface CreateResourcePayload {
  title: string;
  description: string;
  /** Optionnel pour un dossier parent. */
  documentUrl?: string;
  coverImageUrl?: string;
  itemCount?: number;
  /** Indique l'ajout d'un fichier DANS un dossier existant. */
  parentId?: number | null;
}

export interface ProcessResourcePayload {
  status: 'APPROVED' | 'REJECTED';
  adminNote?: string;
}

@Injectable({ providedIn: 'root' })
export class ResourceService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api`;

  getPublished(page = 0, size = 20): Observable<SpringPage<ResourceDto>> {
    const params = new HttpParams().set('page', page).set('size', size).set('sort', 'createdAt,desc');
    return this.http.get<SpringPage<ResourceDto>>(`${this.base}/resources`, { params });
  }

  getMine(page = 0, size = 20): Observable<SpringPage<ResourceDto>> {
    const params = new HttpParams().set('page', page).set('size', size).set('sort', 'createdAt,desc');
    return this.http.get<SpringPage<ResourceDto>>(`${this.base}/me/resources`, { params });
  }

  getAdminQueue(status?: ResourceStatus, page = 0, size = 20): Observable<SpringPage<ResourceDto>> {
    let params = new HttpParams().set('page', page).set('size', size).set('sort', 'createdAt,desc');
    if (status) params = params.set('status', status);
    return this.http.get<SpringPage<ResourceDto>>(`${this.base}/admin/resources`, { params });
  }

  publish(payload: CreateResourcePayload): Observable<ResourceDto> {
    return this.http.post<ResourceDto>(`${this.base}/resources`, payload);
  }

  update(id: number, payload: CreateResourcePayload): Observable<ResourceDto> {
    return this.http.put<ResourceDto>(`${this.base}/admin/resources/${id}`, payload);
  }

  process(id: number, payload: ProcessResourcePayload): Observable<ResourceDto> {
    return this.http.patch<ResourceDto>(`${this.base}/admin/resources/${id}`, payload);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/resources/${id}`);
  }

  adminDelete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/admin/resources/${id}`);
  }

  adminGetById(id: number): Observable<ResourceDto> {
    return this.http.get<ResourceDto>(`${this.base}/admin/resources/${id}`);
  }

  /** Enfants approuvés d'un dossier. */
  getChildren(parentId: number, page = 0, size = 50): Observable<SpringPage<ResourceDto>> {
    const params = new HttpParams().set('page', page).set('size', size).set('sort', 'createdAt,desc');
    return this.http.get<SpringPage<ResourceDto>>(
      `${this.base}/resources/${parentId}/children`,
      { params },
    );
  }

  /** Détail simple (pour le titre du dossier ouvert). */
  getById(id: number): Observable<ResourceDto> {
    return this.http.get<ResourceDto>(`${this.base}/resources/${id}`);
  }
}

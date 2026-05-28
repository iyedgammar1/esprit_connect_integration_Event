import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Evenement, Inscription, InscriptionDTO } from '../models/evenement.model';

export interface AiEventRequest {
  name?: string;
  location?: string;
  startDate?: string;
  endDate?: string;
  description?: string;
  registrationOption?: string;
  maxParticipants?: number | null;
}

export interface AiTextResponse {
  content: string;
  tags?: string[];
}

export interface AiImageRequest extends AiEventRequest {
  sourceImage?: string;
  styleHint?: string;
  posterMode?: boolean;
}

export interface AiImageResponse {
  imageDataUrl: string;
  provider?: string;
  prompt?: string;
}

@Injectable({ providedIn: 'root' })
export class EvenementService {
  private baseUrl = 'http://localhost:8088/GestionEvenement/api';

  constructor(private http: HttpClient) {}

  // ---- Événements ----
  getAllEvenements(): Observable<Evenement[]> {
    return this.http.get<Evenement[]>(`${this.baseUrl}/evenements/retrieve-all`);
  }

  getUpcomingEvenements(): Observable<Evenement[]> {
    return this.http.get<Evenement[]>(`${this.baseUrl}/evenements/upcoming`);
  }

  getEvenementById(id: number): Observable<Evenement> {
    return this.http.get<Evenement>(`${this.baseUrl}/evenements/retrieve/${id}`);
  }

  addEvenement(dto: Evenement): Observable<Evenement> {
    return this.http.post<Evenement>(`${this.baseUrl}/evenements/add`, dto);
  }

  updateEvenement(id: number, dto: Evenement): Observable<Evenement> {
    return this.http.put<Evenement>(`${this.baseUrl}/evenements/update/${id}`, dto);
  }

  deleteEvenement(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/evenements/delete/${id}`);
  }

  // ---- AI Event Assistant ----
  generateDescriptionWithAi(dto: AiEventRequest): Observable<AiTextResponse> {
    return this.http.post<AiTextResponse>(`${this.baseUrl}/ai/events/generate-description`, dto);
  }

  improveDescriptionWithAi(dto: AiEventRequest): Observable<AiTextResponse> {
    return this.http.post<AiTextResponse>(`${this.baseUrl}/ai/events/improve-description`, dto);
  }

  generateTagsWithAi(dto: AiEventRequest): Observable<AiTextResponse> {
    return this.http.post<AiTextResponse>(`${this.baseUrl}/ai/events/generate-tags`, dto);
  }

  generateImageWithAi(dto: AiImageRequest): Observable<AiImageResponse> {
    return this.http.post<AiImageResponse>(`${this.baseUrl}/ai/events/generate-image`, dto);
  }

  // ---- Inscriptions ----
  inscrire(dto: InscriptionDTO): Observable<Inscription> {
    return this.http.post<Inscription>(`${this.baseUrl}/inscriptions/inscrire`, dto);
  }

  getInscriptionsByEvenement(evenementId: number): Observable<Inscription[]> {
    return this.http.get<Inscription[]>(`${this.baseUrl}/inscriptions/by-evenement/${evenementId}`);
  }

  annulerInscription(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/inscriptions/annuler/${id}`);
  }
}

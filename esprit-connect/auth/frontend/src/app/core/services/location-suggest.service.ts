import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of } from 'rxjs';
import { environment } from '../../../environments/environment';
import type { LocationSuggestion } from '../models/location-suggestion.model';
import { parsePhotonResponse } from '../utils/photon-location.util';

const PHOTON_API = 'https://photon.komoot.io/api/';

@Injectable({ providedIn: 'root' })
export class LocationSuggestService {
  private http = inject(HttpClient);

  suggest(query: string, limit = 15): Observable<LocationSuggestion[]> {
    const q = query.trim();
    if (q.length < 2) {
      return of([]);
    }
    const params = new HttpParams().set('q', q).set('limit', limit);
    return this.http
      .get<LocationSuggestion[]>(`${environment.apiUrl}/locations/suggest`, { params })
      .pipe(catchError(() => this.suggestFromPhoton(q, limit)));
  }

  /** Fallback when API is down or not redeployed — Photon allows browser CORS. */
  private suggestFromPhoton(query: string, limit: number): Observable<LocationSuggestion[]> {
    const params = new HttpParams().set('q', query).set('limit', limit).set('lang', 'fr');
    return this.http.get(PHOTON_API, { params }).pipe(map((body) => parsePhotonResponse(body)));
  }
}

import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { MENTORING_API_URL, MENTORING_WS_URL, MENTORING_ICE_SERVERS } from '../mentoring.constants';
import { ApiResponse } from '../models/api-response.model';
import {
  GeocodingResult,
  MapLocationClusterResponse,
  MentorMapItemResponse,
  UserLocationRequest,
  UserLocationResponse
} from '../models/monitoring.models';

@Injectable({ providedIn: 'root' })
export class LocationService {
  private readonly usersBase = `${MENTORING_API_URL}/users`;
  private readonly locationsBase = `${MENTORING_API_URL}/locations`;

  constructor(private http: HttpClient) {}

  getCurrentLocation(): Observable<UserLocationResponse> {
    return this.http.get<ApiResponse<UserLocationResponse>>(`${this.usersBase}/current/location`).pipe(map(r => r.data));
  }

  updateCurrentLocation(payload: UserLocationRequest): Observable<UserLocationResponse> {
    return this.http.put<ApiResponse<UserLocationResponse>>(`${this.usersBase}/current/location`, payload).pipe(map(r => r.data));
  }

  getMapClusters(latitude?: number, longitude?: number, radiusKm?: number): Observable<MapLocationClusterResponse[]> {
    let params = new HttpParams();
    if (latitude != null) params = params.set('latitude', latitude);
    if (longitude != null) params = params.set('longitude', longitude);
    if (radiusKm != null) params = params.set('radiusKm', radiusKm);
    return this.http.get<ApiResponse<MapLocationClusterResponse[]>>(`${this.locationsBase}/map-clusters`, { params }).pipe(map(r => r.data));
  }

  getMentorsNear(latitude: number, longitude: number, radiusKm = 2): Observable<MentorMapItemResponse[]> {
    const params = new HttpParams()
      .set('latitude', latitude)
      .set('longitude', longitude)
      .set('radiusKm', radiusKm);
    return this.http.get<ApiResponse<MentorMapItemResponse[]>>(`${this.locationsBase}/mentors`, { params }).pipe(map(r => r.data));
  }

  geocode(query: string): Observable<GeocodingResult[]> {
    const params = new HttpParams().set('q', query);
    return this.http.get<ApiResponse<GeocodingResult[]>>(`${this.locationsBase}/geocode`, { params })
      .pipe(map(response => response.data));
  }

  googleMapsUrl(latitude?: number, longitude?: number, address?: string): string {
    const hasCoordinates = latitude != null && longitude != null;
    const query = hasCoordinates
      ? `${latitude},${longitude}`
      : (address?.trim() || '');
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  }

}

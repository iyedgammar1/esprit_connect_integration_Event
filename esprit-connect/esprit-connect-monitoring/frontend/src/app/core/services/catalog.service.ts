import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api-response.model';
import { CompanyRequest, CompanyResponse, IndustryRequest, IndustryResponse, JobFunctionRequest, JobFunctionResponse } from '../models/monitoring.models';

@Injectable({ providedIn: 'root' })
export class CatalogService {
  private readonly base = environment.apiUrl;
  constructor(private http: HttpClient) {}

  getCompanies(): Observable<CompanyResponse[]> { return this.http.get<ApiResponse<CompanyResponse[]>>(`${this.base}/companies`).pipe(map(r => r.data)); }
  createCompany(payload: CompanyRequest): Observable<CompanyResponse> { return this.http.post<ApiResponse<CompanyResponse>>(`${this.base}/companies`, payload).pipe(map(r => r.data)); }
  updateCompany(id: number, payload: CompanyRequest): Observable<CompanyResponse> { return this.http.put<ApiResponse<CompanyResponse>>(`${this.base}/companies/${id}`, payload).pipe(map(r => r.data)); }
  deleteCompany(id: number): Observable<void> { return this.http.delete<ApiResponse<void>>(`${this.base}/companies/${id}`).pipe(map(() => void 0)); }

  getIndustries(): Observable<IndustryResponse[]> { return this.http.get<ApiResponse<IndustryResponse[]>>(`${this.base}/industries`).pipe(map(r => r.data)); }
  createIndustry(payload: IndustryRequest): Observable<IndustryResponse> { return this.http.post<ApiResponse<IndustryResponse>>(`${this.base}/industries`, payload).pipe(map(r => r.data)); }
  updateIndustry(id: number, payload: IndustryRequest): Observable<IndustryResponse> { return this.http.put<ApiResponse<IndustryResponse>>(`${this.base}/industries/${id}`, payload).pipe(map(r => r.data)); }
  deleteIndustry(id: number): Observable<void> { return this.http.delete<ApiResponse<void>>(`${this.base}/industries/${id}`).pipe(map(() => void 0)); }

  getJobFunctions(): Observable<JobFunctionResponse[]> { return this.http.get<ApiResponse<JobFunctionResponse[]>>(`${this.base}/job-functions`).pipe(map(r => r.data)); }
  createJobFunction(payload: JobFunctionRequest): Observable<JobFunctionResponse> { return this.http.post<ApiResponse<JobFunctionResponse>>(`${this.base}/job-functions`, payload).pipe(map(r => r.data)); }
  updateJobFunction(id: number, payload: JobFunctionRequest): Observable<JobFunctionResponse> { return this.http.put<ApiResponse<JobFunctionResponse>>(`${this.base}/job-functions/${id}`, payload).pipe(map(r => r.data)); }
  deleteJobFunction(id: number): Observable<void> { return this.http.delete<ApiResponse<void>>(`${this.base}/job-functions/${id}`).pipe(map(() => void 0)); }
}

import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface PollOptionResponse {
  id: number;
  text: string;
  votes: number;
  percent: number;
}

export interface PollResponse {
  id: number;
  postId: number;
  question: string;
  totalVotes: number;
  myVoteOptionId?: number;
  expiresAt?: string;
  createdAt: string;
  options: PollOptionResponse[];
}

export interface CreatePollRequest {
  question: string;
  options: string[];
  expiresAt?: string;
}

@Injectable({ providedIn: 'root' })
export class PollService {
  private readonly base = 'http://localhost:8082/api/posts';

  constructor(private http: HttpClient) {}

  createPoll(postId: number, req: CreatePollRequest): Observable<PollResponse> {
    return this.http.post<PollResponse>(`${this.base}/${postId}/poll`, req);
  }

  getPoll(postId: number): Observable<PollResponse> {
    return this.http.get<PollResponse>(`${this.base}/${postId}/poll`);
  }

  vote(postId: number, optionId: number): Observable<PollResponse> {
    return this.http.post<PollResponse>(`${this.base}/${postId}/poll/vote/${optionId}`, {});
  }
}

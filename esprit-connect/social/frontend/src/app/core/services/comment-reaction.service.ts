import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface CommentLikeResponse {
  liked: boolean;
  likeCount: number;
}

@Injectable({ providedIn: 'root' })
export class CommentReactionService {
  private readonly base = 'http://localhost:8082/api/comments';

  constructor(private http: HttpClient) {}

  toggleLike(commentId: number): Observable<CommentLikeResponse> {
    return this.http.post<CommentLikeResponse>(`${this.base}/${commentId}/like`, {});
  }
}

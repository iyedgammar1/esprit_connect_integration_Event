import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Comment, CreateCommentRequest } from '../models/comment.model';
import { PageResponse } from '../models/post.model';

@Injectable({ providedIn: 'root' })
export class CommentService {
  private readonly API = 'http://localhost:8082/api/posts';

  constructor(private http: HttpClient) {}

  getComments(postId: number, page = 0, size = 20): Observable<PageResponse<Comment>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PageResponse<Comment>>(`${this.API}/${postId}/comments`, { params });
  }

  addComment(postId: number, req: CreateCommentRequest): Observable<Comment> {
    return this.http.post<Comment>(`${this.API}/${postId}/comments`, req);
  }

  updateComment(postId: number, commentId: number, content: string): Observable<Comment> {
    return this.http.put<Comment>(`${this.API}/${postId}/comments/${commentId}`, { content });
  }

  deleteComment(postId: number, commentId: number): Observable<void> {
    return this.http.delete<void>(`${this.API}/${postId}/comments/${commentId}`);
  }

  reportComment(postId: number, commentId: number, reason: string, description?: string): Observable<any> {
    return this.http.post(`${this.API}/${postId}/comments/${commentId}/report`, { reason, description });
  }
}

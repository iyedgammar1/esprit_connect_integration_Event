import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Post } from '../models/post.model';

export interface BookmarkStatus { bookmarked: boolean; }

@Injectable({ providedIn: 'root' })
export class BookmarkService {
  private base = 'http://localhost:8082/api';

  constructor(private http: HttpClient) {}

  toggle(postId: number): Observable<BookmarkStatus> {
    return this.http.post<BookmarkStatus>(`${this.base}/posts/${postId}/bookmark`, {});
  }

  getMyBookmarks(): Observable<Post[]> {
    return this.http.get<Post[]>(`${this.base}/bookmarks`);
  }
}

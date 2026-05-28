import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { CreatePostRequest, PageResponse, Post, StatsResponse, UpdatePostRequest } from '../models/post.model';

@Injectable({ providedIn: 'root' })
export class PostService {
  private readonly API = 'http://localhost:8082/api/posts';

  constructor(private http: HttpClient) {}

  getFeed(page = 0, size = 10, type?: string): Observable<PageResponse<Post>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (type) params = params.set('type', type);
    return this.http.get<PageResponse<Post>>(this.API, { params });
  }

  getPost(id: number): Observable<Post> {
    return this.http.get<Post>(`${this.API}/${id}`);
  }

  getPostsByUser(userId: number, page = 0, size = 10): Observable<PageResponse<Post>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PageResponse<Post>>(`${this.API}/user/${userId}`, { params });
  }

  search(keyword: string, page = 0, size = 10): Observable<PageResponse<Post>> {
    const params = new HttpParams().set('keyword', keyword).set('page', page).set('size', size);
    return this.http.get<PageResponse<Post>>(`${this.API}/search`, { params });
  }

  getByTag(tagName: string, page = 0, size = 10): Observable<PageResponse<Post>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PageResponse<Post>>(`${this.API}/tag/${tagName}`, { params });
  }

  createPost(req: CreatePostRequest): Observable<Post> {
    return this.http.post<Post>(this.API, req);
  }

  updatePost(id: number, req: UpdatePostRequest): Observable<Post> {
    return this.http.put<Post>(`${this.API}/${id}`, req);
  }

  deletePost(id: number): Observable<void> {
    return this.http.delete<void>(`${this.API}/${id}`);
  }

  react(postId: number, type: string): Observable<any> {
    return this.http.post(`${this.API}/${postId}/reactions`, { type });
  }

  // Admin
  getAllPostsAdmin(page = 0, size = 20): Observable<PageResponse<Post>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PageResponse<Post>>(`${this.API}/admin/all`, { params });
  }

  hidePost(id: number): Observable<Post> {
    return this.http.patch<Post>(`${this.API}/admin/${id}/hide`, {});
  }

  restorePost(id: number): Observable<Post> {
    return this.http.patch<Post>(`${this.API}/admin/${id}/restore`, {});
  }

  togglePin(id: number): Observable<Post> {
    return this.http.patch<Post>(`${this.API}/${id}/pin`, {});
  }

  getStats(): Observable<StatsResponse> {
    return this.http.get<StatsResponse>('http://localhost:8082/api/admin/stats');
  }
}

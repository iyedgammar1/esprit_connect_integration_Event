import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Story } from '../models/story.model';

@Injectable({ providedIn: 'root' })
export class StoryService {
  private readonly API = 'http://localhost:8082/api/stories';

  constructor(private http: HttpClient) {}

  getActiveStories(): Observable<Story[]> {
    return this.http.get<Story[]>(this.API);
  }

  createStory(data: { content?: string; mediaUrl?: string; backgroundColor?: string }): Observable<Story> {
    return this.http.post<Story>(this.API, data);
  }

  deleteStory(id: number): Observable<void> {
    return this.http.delete<void>(`${this.API}/${id}`);
  }
}

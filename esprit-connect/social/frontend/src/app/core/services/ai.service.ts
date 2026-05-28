import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export type AiMode = 'summarize' | 'chat' | 'generate' | 'improve' | 'hashtags' | 'career' | 'reply' | 'translate';

export interface AiAnswer {
  text: string;
  points?: string[];
  hashtags?: string[];
  mode: string;
}

export interface AiStatus {
  provider: string;
  ollamaModel: string;
  ollamaRunning?: boolean;
  modelsInstalled?: number;
  modelReady: boolean;
  pullCommand?: string;
  error?: string;
}

@Injectable({ providedIn: 'root' })
export class AiService {
  private readonly API = 'http://localhost:8082/api/ai';

  constructor(private http: HttpClient) {}

  ask(mode: AiMode, input: string, context?: string): Observable<AiAnswer> {
    return this.http.post<AiAnswer>(`${this.API}/ask`, { mode, input, context });
  }

  getStatus(): Observable<AiStatus> {
    return this.http.get<AiStatus>(`${this.API}/status`);
  }

  summarize(content: string)              { return this.ask('summarize', content); }
  chat(message: string)                   { return this.ask('chat', message); }
  generatePost(topic: string, style = '') { return this.ask('generate', topic, style); }
  improve(text: string)                   { return this.ask('improve', text); }
  hashtags(content: string)               { return this.ask('hashtags', content); }
  career(question: string)                { return this.ask('career', question); }
  reply(comment: string, postContent = '') { return this.ask('reply', comment, postContent); }
  translate(text: string, target: 'fr' | 'en' | 'ar' | 'es' | 'de' | 'it' = 'en') {
    return this.ask('translate', text, target);
  }
}

import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { AiService } from './ai.service';

export interface AiSummaryState {
  open: boolean;
  loading: boolean;
  authorName: string;
  text: string;
  points: string[];
}

const EMPTY: AiSummaryState = { open: false, loading: false, authorName: '', text: '', points: [] };

@Injectable({ providedIn: 'root' })
export class AiSummaryService {
  private state$ = new BehaviorSubject<AiSummaryState>(EMPTY);
  readonly state = this.state$.asObservable();

  constructor(private ai: AiService) {}

  open(content: string, authorName: string): void {
    this.state$.next({ open: true, loading: true, authorName, text: '', points: [] });
    this.ai.summarize(content).subscribe({
      next: ans => this.state$.next({
        open: true, loading: false, authorName,
        text: ans.text || '',
        points: ans.points || []
      }),
      error: () => this.state$.next({
        open: true, loading: false, authorName,
        text: '⚠️ Erreur lors du résumé. Réessayez.', points: []
      })
    });
  }

  close(): void {
    this.state$.next(EMPTY);
  }
}

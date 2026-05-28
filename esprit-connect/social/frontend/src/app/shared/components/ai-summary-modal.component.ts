import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AiSummaryService, AiSummaryState } from '../../core/services/ai-summary.service';

@Component({
  selector: 'app-ai-summary-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
<ng-container *ngIf="state$ | async as s">
  <div *ngIf="s.open" class="ai-sum-overlay" (click)="close()">
    <div class="ai-sum-modal" (click)="$event.stopPropagation()">
      <div class="ai-sum-header">
        <div class="d-flex align-items-center gap-2">
          <div class="ai-sum-icon"><i class="bi bi-stars"></i></div>
          <div>
            <div style="font-weight:700;font-size:0.95rem;color:#1e293b">Résumé IA</div>
            <div style="font-size:0.72rem;color:#94a3b8">Publication de {{ s.authorName }}</div>
          </div>
        </div>
        <button (click)="close()" class="ai-sum-close" type="button">
          <i class="bi bi-x-lg"></i>
        </button>
      </div>

      <div class="ai-sum-body">
        <div *ngIf="s.loading" class="ai-sum-loading">
          <div class="ai-sum-spinner"></div>
          <p style="color:#94a3b8;font-size:0.85rem;margin:8px 0 0">L'IA analyse la publication…</p>
        </div>

        <div *ngIf="!s.loading">
          <div class="ai-sum-text" [innerHTML]="formatText(s.text)"></div>

          <div *ngIf="s.points.length > 0" class="ai-sum-points">
            <div class="ai-sum-points-title">
              <i class="bi bi-list-check me-1"></i>Points clés
            </div>
            <ul>
              <li *ngFor="let p of s.points">{{ p }}</li>
            </ul>
          </div>
        </div>
      </div>

      <div class="ai-sum-footer">
        <button class="btn btn-sm btn-light rounded-pill" type="button" (click)="close()">Fermer</button>
      </div>
    </div>
  </div>
</ng-container>
  `
})
export class AiSummaryModalComponent {
  state$ = this.summary.state;

  constructor(private summary: AiSummaryService) {}

  close(): void { this.summary.close(); }

  formatText(text: string): string {
    if (!text) return '';
    const esc = text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    return esc
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/\n/g, '<br>');
  }
}

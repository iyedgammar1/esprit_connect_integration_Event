import { Component, OnInit } from '@angular/core';
import { MentorshipRequestService } from '../../../../core/services/mentorship-request.service';
import { AuthService } from '../../../../core/services/auth.service';
import { MentorshipRequestResponse, RequestStatus } from '../../../../core/models/monitoring.models';

@Component({
  selector: 'app-relationships',
  templateUrl: './relationships.component.html',
  styleUrls: ['./relationships.component.css']
})
export class RelationshipsComponent implements OnInit {
  mode: 'received' | 'sent' = 'sent';
  requests: MentorshipRequestResponse[] = [];
  message = '';
  error = '';
  currentUserId = 1;

  constructor(
    private requestService: MentorshipRequestService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.currentUserId = this.authService.getCurrentUserId();
    this.load();
  }

  setMode(mode: 'received' | 'sent'): void {
    this.mode = mode;
    this.load();
  }

  load(): void {
    this.message = '';
    this.error = '';
    const source = this.mode === 'received'
      ? this.requestService.getReceived(this.currentUserId)
      : this.requestService.getSent(this.currentUserId);
    source.subscribe({
      next: data => this.requests = data,
      error: err => this.error = err?.error?.message || 'Impossible de charger les demandes.'
    });
  }

  updateStatus(request: MentorshipRequestResponse, status: RequestStatus): void {
    this.requestService.update(request.id, { status }).subscribe({
      next: () => { this.message = 'Statut mis a jour avec succes.'; this.load(); },
      error: err => this.error = err?.error?.message || 'Impossible de mettre a jour le statut.'
    });
  }
}

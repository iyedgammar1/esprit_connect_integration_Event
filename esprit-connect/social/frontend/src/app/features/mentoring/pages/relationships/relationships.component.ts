import { Component, OnInit } from '@angular/core';
import { MentorshipRequestService } from '../../services/mentorship-request.service';
import { MentoringAuthService as AuthService } from '../../services/mentoring-auth.service';
import { MentorshipRequestResponse, RequestStatus, UserSummary } from '../../models/monitoring.models';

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
    this.authService.restoreSession().subscribe(user => {
      if (user) {
        this.currentUserId = user.id;
        this.mode = user.role === 'ALUMNI' ? 'received' : 'sent';
      } else {
        this.currentUserId = this.authService.getCurrentUserId();
      }
      this.load();
    });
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

  displayedUser(request: MentorshipRequestResponse): UserSummary {
    return this.mode === 'received' ? request.requester : request.mentorProfile.user;
  }

  displayedSubtitle(request: MentorshipRequestResponse): string {
    const roleOrTitle = this.mode === 'received' ? request.requester.role : request.mentorProfile.jobTitle;
    return `${roleOrTitle} - ${request.status}`;
  }

  displayedMessage(request: MentorshipRequestResponse): string {
    if (this.mode === 'received') {
      return request.message || `${request.requester.fullName} vous suit depuis Find Mentor.`;
    }
    return request.message || `Vous suivez ${request.mentorProfile.user.fullName}.`;
  }
}

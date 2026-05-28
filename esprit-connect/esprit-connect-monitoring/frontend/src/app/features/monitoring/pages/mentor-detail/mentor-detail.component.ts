import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MentorProfileService } from '../../../../core/services/mentor-profile.service';
import { MentorshipRequestService } from '../../../../core/services/mentorship-request.service';
import { MentorProfileResponse } from '../../../../core/models/monitoring.models';

@Component({
  selector: 'app-mentor-detail',
  templateUrl: './mentor-detail.component.html',
  styleUrls: ['./mentor-detail.component.css']
})
export class MentorDetailComponent implements OnInit {
  mentor?: MentorProfileResponse;
  message = '';
  error = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private mentorService: MentorProfileService,
    private requestService: MentorshipRequestService
  ) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.mentorService.getById(id).subscribe({
      next: mentor => this.mentor = mentor,
      error: err => this.error = err?.error?.message || 'Mentor introuvable.'
    });
  }

  connect(): void {
    if (!this.mentor) { return; }
    this.requestService.create({ mentorProfileId: this.mentor.id, message: 'Bonjour, je souhaite echanger avec vous.' }).subscribe({
      next: () => this.message = 'Demande de mentoring envoyee.',
      error: err => this.error = err?.error?.message || 'Impossible d\'envoyer la demande.'
    });
  }

  back(): void { this.router.navigate(['/monitoring/mentors']); }
}

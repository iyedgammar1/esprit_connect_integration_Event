import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AiMentorMatchResponse } from '../../../../core/models/monitoring.models';
import { AiMentorMatchingService } from '../../../../core/services/ai-mentor-matching.service';

type MatchState = 'idle' | 'loading' | 'success' | 'empty' | 'error';

@Component({
  selector: 'app-ai-mentor-matching-card',
  templateUrl: './ai-mentor-matching-card.component.html',
  styleUrls: ['./ai-mentor-matching-card.component.css']
})
export class AiMentorMatchingCardComponent {
  state: MatchState = 'idle';
  matches: AiMentorMatchResponse[] = [];
  errorMessage = '';

  constructor(
    private matchingService: AiMentorMatchingService,
    private router: Router
  ) {}

  analyze(): void {
    if (this.state === 'loading') {
      return;
    }

    this.state = 'loading';
    this.errorMessage = '';

    this.matchingService.getMatches(5).subscribe({
      next: response => {
        this.matches = response.matches || [];
        this.state = this.matches.length ? 'success' : 'empty';
      },
      error: () => {
        this.matches = [];
        this.state = 'error';
        this.errorMessage = 'Unable to load AI matches. Please try again.';
      }
    });
  }

  viewMentor(match: AiMentorMatchResponse): void {
    this.router.navigate(['/monitoring/profile', match.mentorId]);
  }

  schedule(match: AiMentorMatchResponse): void {
    this.router.navigate(['/monitoring/schedule', match.mentorUserId], {
      state: {
        recipient: {
          userId: match.mentorUserId,
          fullName: match.mentorName,
          mentorProfileId: match.mentorId
        }
      }
    });
  }

  seeAll(): void {
    this.router.navigate(['/monitoring/mentors'], { queryParams: { tab: 'mentors' } });
  }

  trackByMentor(_: number, match: AiMentorMatchResponse): number {
    return match.mentorId;
  }
}

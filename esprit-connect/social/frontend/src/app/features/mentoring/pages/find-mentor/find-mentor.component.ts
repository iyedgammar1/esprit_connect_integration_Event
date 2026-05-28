import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { DashboardService } from '../../services/dashboard.service';
import { LocationService } from '../../services/location.service';
import { UserService } from '../../services/user.service';
import {
  DashboardResponse,
  MapLocationClusterResponse,
  MentorProfileResponse,
  StatsItemResponse
} from '../../models/monitoring.models';
import { MentorshipRequestService } from '../../services/mentorship-request.service';

@Component({
  selector: 'app-find-mentor',
  templateUrl: './find-mentor.component.html',
  styleUrls: ['./find-mentor.component.css']
})
export class FindMentorComponent implements OnInit {
  @ViewChild('mentorCarouselTrack') private mentorCarouselTrack?: ElementRef<HTMLDivElement>;

  dashboard: DashboardResponse = this.emptyDashboard();
  mapClusters: MapLocationClusterResponse[] = [];
  mapCenterLat = 36.8065;
  mapCenterLng = 10.1815;
  mapZoom = 12;
  message = '';
  error = '';
  followingIds = new Set<number>();
  currentUserId?: number;

  constructor(
    private dashboardService: DashboardService,
    private locationService: LocationService,
    private userService: UserService,
    private router: Router,
    private requestService: MentorshipRequestService
  ) {}

  ngOnInit(): void {
    this.dashboardService.load().subscribe({
      next: data => {
        this.dashboard = data;
        this.error = '';
      },
      error: () => {
        this.dashboard = this.emptyDashboard();
        this.error = 'Impossible de charger les donnees depuis le backend.';
      }
    });
    this.loadMapClusters();
  }

  private loadMapClusters(): void {
    this.userService.getCurrent().subscribe({
      next: user => {
        this.currentUserId = user.id;
        const lat = user.locationLatitude;
        const lng = user.locationLongitude;
        if (lat != null && lng != null) {
          this.mapCenterLat = lat;
          this.mapCenterLng = lng;
          this.mapZoom = 13;
        }
        this.loadFollowedMentors(user.id);
        this.locationService.getMapClusters(lat ?? undefined, lng ?? undefined, 50).subscribe({
          next: clusters => this.mapClusters = clusters,
          error: () => this.mapClusters = []
        });
      },
      error: () => {
        this.locationService.getMapClusters().subscribe({
          next: clusters => this.mapClusters = clusters,
          error: () => this.mapClusters = []
        });
      }
    });
  }

  get mentors(): MentorProfileResponse[] {
    return (this.dashboard.suggestedMentors || [])
      .filter(mentor => mentor.user.id !== this.currentUserId);
  }

  get companies(): StatsItemResponse[] {
    return (this.dashboard.companies || []).slice(0, 3);
  }

  get industries(): StatsItemResponse[] {
    return (this.dashboard.industries || []).slice(0, 3);
  }

  get jobFunctions(): StatsItemResponse[] {
    return (this.dashboard.jobFunctions || []).slice(0, 5);
  }

  companyLogo(company: StatsItemResponse): string | null {
    const label = company.label?.trim().toLowerCase();
    if (label === 'esprit') {
      return 'assets/images/esprit-logo.png';
    }
    return null;
  }

  connect(mentor: MentorProfileResponse): void {
    this.message = '';
    this.error = '';
    if (mentor.user.id === this.currentUserId) {
      this.error = 'Vous ne pouvez pas ouvrir votre propre profil comme mentor.';
      return;
    }
    const profileId = mentor.id ?? mentor.user.id;
    this.router.navigate(['/mentoring/profile', profileId], { state: { mentor } });
  }

  follow(mentor: MentorProfileResponse): void {
    this.message = '';
    this.error = '';
    if (mentor.user.id === this.currentUserId) {
      this.error = 'Vous ne pouvez pas suivre votre propre profil.';
      return;
    }
    this.requestService.follow(mentor.id).subscribe({
      next: () => {
        this.followingIds.add(mentor.id);
        this.message = `${mentor.user.fullName} added to Mentoring Relationships.`;
      },
      error: err => this.error = err?.error?.message || 'Impossible de suivre ce mentor.'
    });
  }

  private loadFollowedMentors(userId: number): void {
    this.requestService.getSent(userId).subscribe({
      next: requests => {
        this.followingIds = new Set(
          requests
            .filter(request => request.status !== 'REJECTED' && request.status !== 'CANCELLED')
            .map(request => request.mentorProfile.id)
        );
      },
      error: () => undefined
    });
  }

  openCompanyMentors(company: StatsItemResponse): void {
    this.router.navigate(['/mentoring/mentors'], {
      queryParams: { tab: 'mentors', company: company.label, section: 'work' }
    });
  }

  openIndustryMentors(industry: StatsItemResponse): void {
    this.router.navigate(['/mentoring/mentors'], {
      queryParams: { tab: 'mentors', industry: industry.label, section: 'work' }
    });
  }

  openJobFunctionMentors(jobFunction: StatsItemResponse): void {
    this.router.navigate(['/mentoring/mentors'], {
      queryParams: { tab: 'mentors', jobFunction: jobFunction.label, section: 'work' }
    });
  }

  scrollSuggestedMentors(direction: -1 | 1): void {
    const track = this.mentorCarouselTrack?.nativeElement;
    if (!track) {
      return;
    }

    track.scrollBy({
      left: direction * Math.max(190, Math.floor(track.clientWidth * 0.75)),
      behavior: 'smooth'
    });
  }

  trackByMentor(_: number, mentor: MentorProfileResponse): number {
    return mentor.id ?? mentor.user.id;
  }

  private emptyDashboard(): DashboardResponse {
    return { suggestedMentors: [], companies: [], industries: [], jobFunctions: [], pendingRequests: 0 };
  }
}

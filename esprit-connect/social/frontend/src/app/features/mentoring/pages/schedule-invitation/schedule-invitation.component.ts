import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { MentorProfileService } from '../../services/mentor-profile.service';
import { UserService } from '../../services/user.service';
import { ScheduleInvitationService } from '../../services/schedule-invitation.service';
import { UserInteractionService } from '../../services/user-interaction.service';
import {
  AppUserResponse,
  MeetingType,
  MentorProfileResponse,
  ScheduleInvitationRequest
} from '../../models/monitoring.models';

interface RecipientView {
  userId: number;
  fullName: string;
  email?: string;
  mentorProfileId?: number;
}

@Component({
  selector: 'app-schedule-invitation',
  templateUrl: './schedule-invitation.component.html',
  styleUrls: ['./schedule-invitation.component.css']
})
export class ScheduleInvitationComponent implements OnInit {
  @ViewChild('bodyEditor') private bodyEditor?: ElementRef<HTMLDivElement>;

  recipient: RecipientView = { userId: 0, fullName: '' };
  fromDate = '';
  fromTime = '03:00';
  toDate = '';
  toTime = '04:00';
  timezone = 'Europe/Paris (UTC+02:00)';
  meetingType: MeetingType = 'ESPRIT_VIDEO_CHAT';
  topic = '';
  bodyHtml = '';
  bodyText = '';
  notice = '';
  isSubmitting = false;
  showVideoChatHelp = false;

  readonly maxBodyLength = 8000;
  readonly timezoneOptions = [
    'Europe/Paris (UTC+02:00)',
    'Europe/London (UTC+01:00)',
    'Africa/Tunis (UTC+01:00)',
    'America/New_York (UTC-04:00)',
    'America/Los_Angeles (UTC-07:00)',
    'Asia/Dubai (UTC+04:00)',
    'Asia/Tokyo (UTC+09:00)'
  ];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private mentorService: MentorProfileService,
    private userService: UserService,
    private scheduleService: ScheduleInvitationService,
    private interactionService: UserInteractionService
  ) {}

  ngOnInit(): void {
    const userId = Number(this.route.snapshot.paramMap.get('userId'));
    const today = new Date();
    const isoDate = this.toDateInputValue(today);
    this.fromDate = isoDate;
    this.toDate = isoDate;

    const stateRecipient = history.state?.recipient as RecipientView | undefined;
    if (stateRecipient && stateRecipient.userId) {
      this.recipient = stateRecipient;
      return;
    }

    if (userId > 0) {
      this.resolveRecipient(userId);
    }
  }

  back(): void {
    if (this.recipient.userId) {
      this.router.navigate(['/mentoring/profile', this.recipient.mentorProfileId || this.recipient.userId]);
      return;
    }
    this.router.navigate(['/mentoring/find']);
  }

  setMeetingType(type: MeetingType): void {
    this.meetingType = type;
  }

  toggleVideoChatHelp(): void {
    this.showVideoChatHelp = !this.showVideoChatHelp;
  }

  syncBody(event: Event): void {
    const target = event.target as HTMLElement;
    this.bodyHtml = target.innerHTML;
    this.bodyText = target.innerText || '';
  }

  format(command: string): void {
    this.bodyEditor?.nativeElement.focus();
    if (command === 'link') {
      const url = window.prompt('Coller un lien');
      if (url) {
        document.execCommand('createLink', false, url);
      }
      this.captureBody();
      return;
    }
    if (command === 'emoji') {
      document.execCommand('insertText', false, '\u263a');
      this.captureBody();
      return;
    }
    document.execCommand(command, false);
    this.captureBody();
  }

  canSend(): boolean {
    return !this.isSubmitting
      && !!this.recipient.userId
      && !!this.topic.trim()
      && !!this.fromDate
      && !!this.toDate
      && this.computeFromDateTime() <= this.computeToDateTime();
  }

  send(): void {
    if (!this.canSend()) {
      this.notice = 'Verifiez les dates, le sujet et le destinataire.';
      return;
    }

    const payload: ScheduleInvitationRequest = {
      recipientId: this.recipient.userId,
      mentorProfileId: this.recipient.mentorProfileId,
      fromDateTime: this.toIsoLocal(this.computeFromDateTime()),
      toDateTime: this.toIsoLocal(this.computeToDateTime()),
      timezone: this.timezone,
      meetingType: this.meetingType,
      topic: this.topic.trim(),
      bodyHtml: this.bodyHtml || ''
    };

    this.isSubmitting = true;
    this.scheduleService.create(payload).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.notice = `Invitation envoyee a ${this.recipient.fullName}.`;
        this.interactionService.record({
          targetUserId: this.recipient.userId,
          targetMentorProfileId: this.recipient.mentorProfileId,
          type: 'SCHEDULE_REQUESTED',
          summary: `Invitation envoyee a ${this.recipient.fullName} pour ${payload.fromDateTime}`
        }).subscribe({ error: () => undefined });
        window.setTimeout(() => this.back(), 600);
      },
      error: error => {
        this.isSubmitting = false;
        this.notice = error?.error?.message || 'Impossible d\'envoyer l\'invitation au backend.';
      }
    });
  }

  dismissNotice(): void {
    this.notice = '';
  }

  openGoogleCalendar(): void {
    window.open('https://calendar.google.com', '_blank', 'noopener');
  }

  get bodyLength(): number {
    return this.bodyText.length;
  }

  private captureBody(): void {
    if (this.bodyEditor) {
      this.bodyHtml = this.bodyEditor.nativeElement.innerHTML;
      this.bodyText = this.bodyEditor.nativeElement.innerText || '';
    }
  }

  private computeFromDateTime(): Date {
    return new Date(`${this.fromDate}T${this.fromTime || '00:00'}:00`);
  }

  private computeToDateTime(): Date {
    return new Date(`${this.toDate}T${this.toTime || '00:00'}:00`);
  }

  private toDateInputValue(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private toIsoLocal(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}:00`;
  }

  private fromMentorProfile(mentor: MentorProfileResponse): RecipientView {
    return {
      userId: mentor.user.id,
      fullName: mentor.user.fullName,
      email: mentor.user.email,
      mentorProfileId: mentor.id
    };
  }

  private resolveRecipient(id: number): void {
    forkJoin({
      user: this.userService.getById(id).pipe(catchError(() => of(null as AppUserResponse | null))),
      mentors: this.mentorService.getAll().pipe(catchError(() => of([] as MentorProfileResponse[]))),
      mentorById: this.mentorService.getById(id).pipe(catchError(() => of(null as MentorProfileResponse | null)))
    }).subscribe(({ user, mentors, mentorById }) => {
      const mentorForUser = mentors.find(mentor => mentor.user.id === id);
      if (mentorForUser) {
        this.recipient = this.fromMentorProfile(mentorForUser);
        return;
      }
      if (user) {
        this.recipient = {
          userId: user.id,
          fullName: user.fullName,
          email: user.email
        };
        return;
      }
      if (mentorById) {
        this.recipient = this.fromMentorProfile(mentorById);
        return;
      }
      this.notice = 'Destinataire introuvable.';
    });
  }

  private fallbackRecipientFromUser(userId: number): void {
    this.userService.getById(userId).subscribe({
      next: (user: AppUserResponse) => {
        this.recipient = {
          userId: user.id,
          fullName: user.fullName,
          email: user.email
        };
      },
      error: () => {
        this.notice = 'Destinataire introuvable.';
      }
    });
  }
}

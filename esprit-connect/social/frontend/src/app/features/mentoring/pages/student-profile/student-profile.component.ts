import { Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MentorProfileService } from '../../services/mentor-profile.service';
import {
  AiCoachResponse,
  DirectConversationResponse,
  DirectMessageRequest,
  DirectMessageResponse,
  InteractionType,
  MentorProfileResponse,
  MessageModerationResponse,
  PresenceStatus,
  UserSummary,
  VideoCallResponse
} from '../../models/monitoring.models';
import { DirectMessageService } from '../../services/direct-message.service';
import { VideoCallService } from '../../services/video-call.service';
import { UserInteractionService } from '../../services/user-interaction.service';
import { SettingsService } from '../../services/settings.service';
import { MentoringAuthService as AuthService } from '../../services/mentoring-auth.service';
import { VideoCallWebRtcService } from '../../services/video-call-webrtc.service';
import { StudentAiAssistantService } from '../../services/student-ai-assistant.service';

export interface StudentProfileView {
  id: number;
  userId: number;
  mentorProfileId: number;
  fullName: string;
  roleLabel: string;
  email: string;
  presenceStatus?: PresenceStatus;
  isOnline?: boolean;
  fieldOfStudy: string;
  institutionProgram: string;
}

interface DirectMessage {
  id?: number;
  author: 'me' | 'contact' | 'system';
  text: string;
  attachment?: string;
  attachmentContentType?: string;
  attachmentDataBase64?: string;
  attachmentDownloadUrl?: string;
}

interface DirectContact extends UserSummary {
  lastAt?: string;
}

interface ScheduleRecipient {
  userId: number;
  fullName: string;
  email?: string;
  mentorProfileId?: number;
}

type VideoMeetingStep = 'confirm' | 'permission' | 'ready' | 'call' | 'ended';

@Component({
  selector: 'app-student-profile',
  templateUrl: './student-profile.component.html',
  styleUrls: ['./student-profile.component.css']
})
export class StudentProfileComponent implements OnInit, OnDestroy {
  @ViewChild('messageEditor') private messageEditor?: ElementRef<HTMLDivElement>;
  @ViewChild('messageFileInput') private messageFileInput?: ElementRef<HTMLInputElement>;
  @ViewChild('dmFileInput') private dmFileInput?: ElementRef<HTMLInputElement>;
  @ViewChild('previewVideo') private previewVideo?: ElementRef<HTMLVideoElement>;
  @ViewChild('selfCallVideo') private selfCallVideo?: ElementRef<HTMLVideoElement>;
  @ViewChild('remoteCallVideo') private remoteCallVideo?: ElementRef<HTMLVideoElement>;

  profile: StudentProfileView = this.defaultProfile(0, '');
  isMessageDialogOpen = false;
  isVideoWorkspaceOpen = false;
  isVideoPromptOpen = false;
  isVideoCallActive = false;
  videoMeetingStep: VideoMeetingStep = 'confirm';
  meetingName = 'Rahmeni Eya';
  meetingId = '';
  meetingAccessGranted = false;
  meetingAccessWarning = false;
  hasCameraDevice = false;
  hasMicrophoneDevice = false;
  isMicEnabled = false;
  isCameraEnabled = false;
  callElapsedSeconds = 0;
  micLevel = 0;
  hasCallHistory = false;
  callHistoryDate = '';
  callHistoryTime = '';
  actionNotice = '';
  messageDraft = '';
  attachedFileName = '';
  attachedFileContentType = '';
  attachedFileDataBase64 = '';
  attachedFileLoading = false;
  dmSearch = '';
  dmComposer = '';
  dmAttachmentName = '';
  dmAttachmentContentType = '';
  dmAttachmentDataBase64 = '';
  dmAttachmentLoading = false;
  coachNeed = '';
  profileAiCoach?: AiCoachResponse;
  messageModeration?: MessageModerationResponse;
  directMessageModeration?: MessageModerationResponse;
  isProfileAiLoading = false;
  isMessageModerating = false;
  isDirectMessageModerating = false;
  directMessages: DirectMessage[] = [];
  directContacts: DirectContact[] = [];
  allVideoCalls: VideoCallResponse[] = [];
  selectedDirectContact?: DirectContact;
  private mediaStream?: MediaStream;
  private callTimerId?: number;
  private audioContext?: AudioContext;
  private micAnalyser?: AnalyserNode;
  private micAnimationFrameId?: number;
  hasRemoteVideo = false;
  isOverlayCallVisible = false;

  willingHelpItems: string[] = [];
  seekingHelpItems: string[] = [];
  offeringMentoringItems: string[] = [];
  seekingMentoringItems: string[] = [];

  private currentVideoCallId?: number;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private mentorService: MentorProfileService,
    private directMessageService: DirectMessageService,
    private videoCallService: VideoCallService,
    private interactionService: UserInteractionService,
    private settingsService: SettingsService,
    private authService: AuthService,
    private videoCallWebRtc: VideoCallWebRtcService,
    private studentAiAssistantService: StudentAiAssistantService
  ) {}

  ngOnInit(): void {
    this.videoCallWebRtc.state$.subscribe(state => {
      this.isOverlayCallVisible = state.visible;
    });
    this.authService.restoreSession().subscribe();
    this.authService.currentUser$.subscribe(user => {
      if (user && (this.isVideoWorkspaceOpen || this.directMessages.length === 0)) {
        this.loadDirectMessages();
      }
    });

    const id = Number(this.route.snapshot.paramMap.get('id'));
    const stateMentor = history.state?.mentor as MentorProfileResponse | undefined;

    if (stateMentor) {
      this.setProfile(this.toProfileView(stateMentor));
      return;
    }

    if (id) {
      this.loadProfileById(id);
      return;
    }

    this.mentorService.getSuggested().subscribe({
      next: mentors => {
        const mentor = mentors[0];
        if (mentor) {
          this.setProfile(this.toProfileView(mentor));
        }
      },
      error: () => this.showNotice('Impossible de charger les profils depuis le backend.')
    });
  }

  ngOnDestroy(): void {
    this.persistCurrentVideoCallOnExit();
    this.stopCallTimer();
    this.stopMediaStream();
    this.stopMicMeter();
  }

  back(): void {
    this.router.navigate(['/mentoring/find']);
  }

  openMessageDialog(draft = ''): void {
    this.messageDraft = draft;
    this.clearMessageAttachment();
    this.isMessageDialogOpen = true;
    window.setTimeout(() => {
      this.setEditorText(draft);
      this.messageEditor?.nativeElement.focus();
    });
  }

  closeMessageDialog(): void {
    this.isMessageDialogOpen = false;
  }

  sendMessage(): void {
    if (!this.canSendMessage()) {
      return;
    }

    const payload: DirectMessageRequest = {
      recipientId: this.profile.userId,
      body: this.messageDraft.trim() || `Attachment sent to ${this.profile.fullName}`,
      attachmentName: this.attachedFileName || undefined,
      attachmentContentType: this.attachedFileContentType || undefined,
      attachmentDataBase64: this.attachedFileDataBase64 || undefined
    };
    this.moderateMessageBeforeSend(payload.body, () => this.submitProfileMessage(payload));
  }

  private submitProfileMessage(payload: DirectMessageRequest): void {
    this.directMessageService.send(payload).subscribe({
      next: message => {
        this.directMessages.push(this.toDirectMessageView(message));
        this.recordInteraction('MESSAGE_SENT', `Message sent to ${this.profile.fullName}`);
        this.showNotice(`Message sent to ${this.profile.fullName}.`);
        this.messageDraft = '';
        this.messageModeration = undefined;
        this.clearMessageAttachment();
        this.setEditorText('');
        this.closeMessageDialog();
      },
      error: error => this.showNotice(this.backendErrorMessage(error, 'Impossible d envoyer le message au backend.'))
    });
  }

  canSendMessage(): boolean {
    return !this.attachedFileLoading
      && !this.isMessageModerating
      && (!!this.messageDraft.trim() || !!this.attachedFileDataBase64);
  }

  syncMessageDraft(event: Event): void {
    this.messageDraft = (event.target as HTMLElement).innerText || '';
  }

  formatMessage(command: string): void {
    this.messageEditor?.nativeElement.focus();

    if (command === 'link') {
      const url = window.prompt('Paste a link');
      if (url) {
        document.execCommand('createLink', false, url);
      }
      this.readEditorText();
      return;
    }

    if (command === 'emoji') {
      document.execCommand('insertText', false, '\u263a');
      this.readEditorText();
      return;
    }

    document.execCommand(command, false);
    this.readEditorText();
  }

  attachFile(): void {
    this.messageFileInput?.nativeElement.click();
  }

  handleAttachment(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      this.clearMessageAttachment();
      return;
    }
    this.attachedFileName = file.name;
    this.attachedFileContentType = file.type || 'application/octet-stream';
    this.attachedFileLoading = true;
    this.readFileAsBase64(
      file,
      value => this.attachedFileDataBase64 = value,
      () => this.attachedFileLoading = false,
      () => {
        this.showNotice('Impossible de lire cette piece jointe.');
        this.clearMessageAttachment();
      }
    );
  }

  openVideoChat(): void {
    this.isVideoWorkspaceOpen = true;
    this.isVideoPromptOpen = true;
    this.isVideoCallActive = false;
    this.videoMeetingStep = 'confirm';
    this.dmSearch = '';
    this.loadDirectMessagingOverview();
  }

  closeVideoWorkspace(): void {
    this.persistCurrentVideoCallOnExit();
    this.stopMediaStream();
    this.isVideoWorkspaceOpen = false;
    this.isVideoPromptOpen = false;
    this.isVideoCallActive = false;
    this.videoMeetingStep = 'confirm';
    this.dmComposer = '';
    this.clearDirectMessageAttachment();
    this.currentVideoCallId = undefined;
  }

  navigateVideoWorkspace(path: string): void {
    this.closeVideoWorkspace();
    this.router.navigate([path]);
  }

  openVideoPrompt(): void {
    this.isVideoPromptOpen = true;
    this.videoMeetingStep = 'confirm';
  }

  closeVideoPrompt(): void {
    if (this.currentVideoCallId && this.videoMeetingStep !== 'call' && this.videoMeetingStep !== 'ended') {
      this.videoCallService.cancel(this.currentVideoCallId).subscribe({ error: () => undefined });
      this.currentVideoCallId = undefined;
    }
    this.isVideoPromptOpen = false;
  }

  async startVideoChat(): Promise<void> {
    this.stopMediaStream();
    this.meetingName = this.meetingName.trim() || 'Rahmeni Eya';
    this.meetingAccessWarning = false;
    if (this.activeDirectContactId === this.currentUserId) {
      this.meetingAccessWarning = true;
      this.showNotice('Impossible de demarrer un appel avec vous-meme.');
      return;
    }
    this.videoCallService.start({
      recipientId: this.activeDirectContactId,
      mentorProfileId: this.activeDirectContactId === this.profile.userId ? this.profile.mentorProfileId : undefined,
      displayName: this.meetingName
    }).subscribe({
      next: call => {
        this.currentVideoCallId = call.id;
        this.meetingId = call.meetingId;
        this.isVideoPromptOpen = false;
        void this.videoCallWebRtc.startOutgoingCall(
          call,
          this.videoContactName,
          this.meetingName,
          () => {
            this.loadCallHistory();
            this.loadDirectMessages();
          }
        );
        this.recordInteraction('VIDEO_CHAT_REQUESTED', `Video chat requested with ${this.videoContactName}`);
      },
      error: error => {
        this.meetingAccessWarning = true;
        this.showNotice(this.backendErrorMessage(error, 'Impossible de preparer l appel video cote backend.'));
      }
    });
  }

  async joinMeeting(): Promise<void> {
    if (!this.meetingName.trim()) {
      this.meetingAccessWarning = true;
      return;
    }
    await this.videoCallWebRtc.joinOutgoingCall(() => this.loadCallHistory());
  }

  endVideoChat(): void {
    this.videoCallWebRtc.endActiveCall();
  }

  closeEndedCallWindow(): void {
    this.loadCallHistory();
    this.isVideoPromptOpen = false;
    this.videoMeetingStep = 'confirm';
    this.currentVideoCallId = undefined;
  }

  closeMeetingWindow(): void {
    this.persistCurrentVideoCallOnExit();
    this.stopCallTimer();
    this.stopMediaStream();
    this.isVideoPromptOpen = false;
    this.isVideoCallActive = false;
    this.videoMeetingStep = 'confirm';
    this.currentVideoCallId = undefined;
  }

  callAgain(): void {
    this.openVideoPrompt();
  }

  async toggleMic(): Promise<void> {
    if (this.isMicEnabled) {
      this.isMicEnabled = false;
      this.mediaStream?.getAudioTracks().forEach(track => track.enabled = false);
      this.stopMicMeter();
      return;
    }

    await this.enableMicrophone();
  }

  async toggleCamera(): Promise<void> {
    if (this.isCameraEnabled) {
      this.isCameraEnabled = false;
      this.mediaStream?.getVideoTracks().forEach(track => track.enabled = false);
      return;
    }

    await this.enableCamera();
    window.setTimeout(() => {
      this.attachStreamToPreviewVideo();
      this.attachStreamToSelfVideo();
    });
  }

  canSendDirectMessage(): boolean {
    return !this.dmAttachmentLoading
      && !this.isDirectMessageModerating
      && (!!this.dmComposer.trim() || !!this.dmAttachmentDataBase64);
  }

  sendDirectMessage(): void {
    if (!this.canSendDirectMessage()) {
      return;
    }

    const payload: DirectMessageRequest = {
      recipientId: this.activeDirectContactId,
      body: this.dmComposer.trim() || `Attachment sent to ${this.videoContactName}`,
      attachmentName: this.dmAttachmentName || undefined,
      attachmentContentType: this.dmAttachmentContentType || undefined,
      attachmentDataBase64: this.dmAttachmentDataBase64 || undefined
    };
    this.moderateDirectMessageBeforeSend(payload.body, () => this.submitDirectMessage(payload));
  }

  private submitDirectMessage(payload: DirectMessageRequest): void {
    this.directMessageService.send(payload).subscribe({
      next: message => {
        this.directMessages.push(this.toDirectMessageView(message));
        this.dmComposer = '';
        this.directMessageModeration = undefined;
        this.clearDirectMessageAttachment();
        this.loadDirectMessagingOverview(false);
        if (this.dmFileInput) {
          this.dmFileInput.nativeElement.value = '';
        }
      },
      error: error => this.showNotice(this.backendErrorMessage(error, 'Impossible d envoyer le message direct.'))
    });
  }

  attachDirectMessageFile(): void {
    this.dmFileInput?.nativeElement.click();
  }

  handleDirectMessageAttachment(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      this.clearDirectMessageAttachment();
      return;
    }
    this.dmAttachmentName = file.name;
    this.dmAttachmentContentType = file.type || 'application/octet-stream';
    this.dmAttachmentLoading = true;
    this.readFileAsBase64(
      file,
      value => this.dmAttachmentDataBase64 = value,
      () => this.dmAttachmentLoading = false,
      () => {
        this.showNotice('Impossible de lire cette piece jointe.');
        this.clearDirectMessageAttachment();
      }
    );
  }

  requestStudentCoach(context: 'DIRECT_MESSAGE' | 'VIDEO_CALL' | 'PROFILE'): void {
    if (this.isProfileAiLoading) {
      return;
    }
    this.isProfileAiLoading = true;
    this.studentAiAssistantService.coach({
      context,
      recipientId: this.activeDirectContactId || this.profile.userId,
      mentorProfileId: this.profile.mentorProfileId,
      draftMessage: this.messageDraft || this.dmComposer,
      topic: this.profile.fieldOfStudy || this.profile.roleLabel
    }).subscribe({
      next: response => {
        this.profileAiCoach = response;
        this.isProfileAiLoading = false;
      },
      error: () => {
        this.isProfileAiLoading = false;
        this.showNotice('Coach IA indisponible pour le moment.');
      }
    });
  }

  requestCoachFromNeed(): void {
    const need = this.coachNeed.trim();
    if (!need || this.isProfileAiLoading) {
      return;
    }
    this.isProfileAiLoading = true;
    this.studentAiAssistantService.coach({
      context: 'DIRECT_MESSAGE',
      recipientId: this.activeDirectContactId || this.profile.userId,
      mentorProfileId: this.profile.mentorProfileId,
      topic: need
    }).subscribe({
      next: response => {
        this.profileAiCoach = response;
        this.isProfileAiLoading = false;
      },
      error: () => {
        this.isProfileAiLoading = false;
        this.showNotice('Coach IA indisponible pour le moment.');
      }
    });
  }

  useCoachMessageInDialog(): void {
    if (!this.profileAiCoach?.suggestedMessage) {
      return;
    }
    if (!this.isMessageDialogOpen) {
      this.openMessageDialog(this.profileAiCoach.suggestedMessage);
      return;
    }
    this.messageDraft = this.profileAiCoach.suggestedMessage;
    this.setEditorText(this.profileAiCoach.suggestedMessage);
  }

  useCoachMessageInDirectChat(): void {
    if (this.profileAiCoach?.suggestedMessage) {
      this.dmComposer = this.profileAiCoach.suggestedMessage;
    }
  }

  useModerationRewriteInDialog(): void {
    if (!this.messageModeration?.suggestedRewrite) {
      return;
    }
    this.messageDraft = this.messageModeration.suggestedRewrite;
    this.setEditorText(this.messageModeration.suggestedRewrite);
  }

  attachmentUrl(message: DirectMessage): string {
    return `data:${message.attachmentContentType || 'application/octet-stream'};base64,${message.attachmentDataBase64 || ''}`;
  }

  openAttachment(message: DirectMessage): void {
    if (message.attachmentDataBase64) {
      const blob = this.base64ToBlob(message.attachmentDataBase64, message.attachmentContentType || 'application/octet-stream');
      this.openBlob(blob);
      return;
    }
    if (!message.id || !message.attachmentDownloadUrl) {
      return;
    }
    this.directMessageService.downloadAttachment(message.id).subscribe({
      next: blob => this.openBlob(blob),
      error: () => this.showNotice('Impossible d ouvrir cette piece jointe.')
    });
  }

  private openBlob(blob: Blob): void {
    const url = window.URL.createObjectURL(blob);
    window.open(url, '_blank', 'noopener');
    window.setTimeout(() => window.URL.revokeObjectURL(url), 60000);
  }

  get filteredDirectContacts(): DirectContact[] {
    const term = this.dmSearch.trim().toLowerCase();
    return this.directContacts.filter(contact => !term || contact.fullName.toLowerCase().includes(term));
  }

  get isDirectMessageVisible(): boolean {
    return this.videoContactName.toLowerCase().includes(this.dmSearch.trim().toLowerCase());
  }

  get videoContactName(): string {
    return this.selectedDirectContact?.fullName || this.profile.fullName;
  }

  get activeDirectContactId(): number {
    return this.selectedDirectContact?.id || this.profile.userId;
  }

  isContactOnline(contact?: { presenceStatus?: string; isOnline?: boolean }): boolean {
    return !!contact?.isOnline || contact?.presenceStatus === 'ONLINE';
  }

  get contactInitials(): string {
    return this.initialsFor(this.videoContactName);
  }

  get selfInitials(): string {
    return this.initialsFor(this.meetingName || 'Rahmeni Eya');
  }

  get callTimerDisplay(): string {
    const minutes = Math.floor(this.callElapsedSeconds / 60);
    const seconds = this.callElapsedSeconds % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  get canJoinMeeting(): boolean {
    return !!this.meetingName.trim();
  }

  focusDirectMessages(): void {
    this.dmSearch = '';
  }

  selectDirectContact(contact?: DirectContact): void {
    if (contact) {
      this.selectedDirectContact = contact;
    }
    this.dmSearch = '';
    this.loadDirectMessages();
    this.loadCallHistory();
  }

  openScheduleDialog(): void {
    this.navigateToSchedule({
      userId: this.profile.userId,
      fullName: this.profile.fullName,
      email: this.profile.email,
      mentorProfileId: this.profile.mentorProfileId
    });
  }

  openScheduleForActiveContact(): void {
    const contact = this.selectedDirectContact || this.profileContact();
    this.navigateToSchedule({
      userId: contact.id,
      fullName: contact.fullName,
      email: contact.email,
      mentorProfileId: contact.id === this.profile.userId ? this.profile.mentorProfileId : undefined
    }, true);
  }

  private navigateToSchedule(recipient: ScheduleRecipient, closeWorkspace = false): void {
    if (recipient.userId === this.currentUserId) {
      this.showNotice('Impossible de planifier une reunion avec vous-meme.');
      return;
    }

    if (closeWorkspace) {
      this.closeVideoWorkspace();
    }

    this.router.navigate(['/mentoring/schedule', recipient.userId], {
      state: {
        recipient
      }
    });
  }

  requestHelp(): void {
    this.recordInteraction('HELP_REQUESTED', `Help requested from ${this.profile.fullName}`);
    this.openMessageDialog(`Hi ${this.profile.fullName}, I would like to request help with introductions to connections.`);
  }

  offerHelp(): void {
    this.recordInteraction('HELP_OFFERED', `Help offered to ${this.profile.fullName}`);
    this.openMessageDialog(`Hi ${this.profile.fullName}, I can help with introductions, workplace questions, or meeting for coffee.`);
  }

  requestMentoring(): void {
    this.recordInteraction('MENTORING_REQUESTED', `Mentoring requested from ${this.profile.fullName}`);
    this.openMessageDialog(`Hi ${this.profile.fullName}, I would like to request mentoring for career advice, resume review, and internship guidance.`);
  }

  offerMentoring(): void {
    this.recordInteraction('MENTORING_OFFERED', `Mentoring offered to ${this.profile.fullName}`);
    this.openMessageDialog(`Hi ${this.profile.fullName}, I can offer mentoring for career advice, resume review, and internship guidance.`);
  }

  dismissNotice(): void {
    this.actionNotice = '';
  }

  showAchievementsInfo(event: Event): void {
    event.preventDefault();
    this.showNotice('Achievements show profile badges earned in the mentoring program.');
  }

  private setProfile(profile: StudentProfileView): void {
    this.profile = profile;
    this.selectedDirectContact = this.profileContact();
    this.loadMentoringSettings();
    this.loadCallHistory();
    this.loadDirectMessages();
    this.recordInteraction('PROFILE_VIEWED', `Viewed profile of ${profile.fullName}`);
  }

  private loadProfileById(id: number): void {
    this.mentorService.getById(id).subscribe({
      next: mentor => this.setProfile(this.toProfileView(mentor)),
      error: () => this.loadProfileByUserId(id)
    });
  }

  private loadProfileByUserId(userId: number): void {
    this.mentorService.getAll().subscribe({
      next: mentors => {
        const mentor = mentors.find(item => item.user.id === userId);
        if (mentor) {
          this.setProfile(this.toProfileView(mentor));
          return;
        }
        this.showNotice('Impossible de charger ce profil depuis le backend.');
      },
      error: () => this.showNotice('Impossible de charger ce profil depuis le backend.')
    });
  }

  private showNotice(message: string): void {
    this.actionNotice = message;
  }

  private setEditorText(value: string): void {
    if (this.messageEditor) {
      this.messageEditor.nativeElement.textContent = value;
    }
  }

  private readEditorText(): void {
    this.messageDraft = this.messageEditor?.nativeElement.innerText || '';
  }

  private async enableMicrophone(): Promise<void> {
    const existingTrack = this.mediaStream?.getAudioTracks().find(track => track.readyState === 'live');
    if (existingTrack) {
      existingTrack.enabled = true;
      this.hasMicrophoneDevice = true;
      this.isMicEnabled = true;
      this.meetingAccessGranted = true;
      this.meetingAccessWarning = false;
      this.startMicMeter();
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      this.meetingAccessWarning = true;
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const track = stream.getAudioTracks()[0];
      if (!track) {
        this.meetingAccessWarning = true;
        return;
      }

      const targetStream = this.ensureMediaStream();
      targetStream.getAudioTracks().forEach(existing => {
        targetStream.removeTrack(existing);
        existing.stop();
      });
      targetStream.addTrack(track);
      this.hasMicrophoneDevice = true;
      this.isMicEnabled = true;
      this.meetingAccessGranted = true;
      this.meetingAccessWarning = false;
      this.startMicMeter();
    } catch {
      this.hasMicrophoneDevice = false;
      this.isMicEnabled = false;
      this.meetingAccessWarning = true;
    }
  }

  private async enableCamera(): Promise<void> {
    const existingTrack = this.mediaStream?.getVideoTracks().find(track => track.readyState === 'live');
    if (existingTrack) {
      existingTrack.enabled = true;
      this.hasCameraDevice = true;
      this.isCameraEnabled = true;
      this.meetingAccessGranted = true;
      this.meetingAccessWarning = false;
      window.setTimeout(() => {
        this.attachStreamToPreviewVideo();
        this.attachStreamToSelfVideo();
      });
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      this.meetingAccessWarning = true;
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      const track = stream.getVideoTracks()[0];
      if (!track) {
        this.meetingAccessWarning = true;
        return;
      }

      const targetStream = this.ensureMediaStream();
      targetStream.getVideoTracks().forEach(existing => {
        targetStream.removeTrack(existing);
        existing.stop();
      });
      targetStream.addTrack(track);
      this.hasCameraDevice = true;
      this.isCameraEnabled = true;
      this.meetingAccessGranted = true;
      this.meetingAccessWarning = false;
      window.setTimeout(() => {
        this.attachStreamToPreviewVideo();
        this.attachStreamToSelfVideo();
      });
    } catch {
      this.hasCameraDevice = false;
      this.isCameraEnabled = false;
      this.meetingAccessWarning = true;
    }
  }

  private ensureMediaStream(): MediaStream {
    if (!this.mediaStream) {
      this.mediaStream = new MediaStream();
    }
    return this.mediaStream;
  }

  private attachStreamToPreviewVideo(): void {
    const video = this.previewVideo?.nativeElement;
    if (!video || !this.mediaStream || !this.isCameraEnabled) {
      return;
    }

    video.srcObject = this.mediaStream;
    void video.play();
  }

  private attachStreamToSelfVideo(): void {
    const video = this.selfCallVideo?.nativeElement;
    if (!video || !this.mediaStream || !this.isCameraEnabled) {
      return;
    }

    video.srcObject = this.mediaStream;
    void video.play();
  }

  private initialsFor(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (!parts.length) {
      return 'RE';
    }
    return parts.slice(0, 2).map(part => part[0]).join('').toUpperCase();
  }

  private stopMediaStream(): void {
    this.mediaStream?.getTracks().forEach(track => track.stop());
    this.mediaStream = undefined;
    this.hasCameraDevice = false;
    this.hasMicrophoneDevice = false;
    this.meetingAccessGranted = false;
    this.meetingAccessWarning = false;
    this.isMicEnabled = false;
    this.isCameraEnabled = false;
    this.stopMicMeter();
  }

  private startCallTimer(): void {
    this.stopCallTimer();
    this.callElapsedSeconds = 0;
    this.callTimerId = window.setInterval(() => {
      this.callElapsedSeconds += 1;
    }, 1000);
  }

  private stopCallTimer(): void {
    if (this.callTimerId) {
      window.clearInterval(this.callTimerId);
      this.callTimerId = undefined;
    }
  }

  private startMicMeter(): void {
    this.stopMicMeter();

    const audioTrack = this.mediaStream?.getAudioTracks()[0];
    if (!this.mediaStream || !audioTrack) {
      this.micLevel = 0;
      return;
    }

    const AudioContextConstructor = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextConstructor) {
      return;
    }

    this.audioContext = new AudioContextConstructor();
    const source = this.audioContext.createMediaStreamSource(new MediaStream([audioTrack]));
    this.micAnalyser = this.audioContext.createAnalyser();
    this.micAnalyser.fftSize = 256;
    source.connect(this.micAnalyser);

    const data = new Uint8Array(this.micAnalyser.frequencyBinCount);
    const tick = () => {
      if (!this.micAnalyser || !this.isMicEnabled) {
        this.micLevel = 0;
      } else {
        this.micAnalyser.getByteFrequencyData(data);
        const average = data.reduce((sum, value) => sum + value, 0) / data.length;
        this.micLevel = Math.min(100, Math.round((average / 128) * 100));
      }
      this.micAnimationFrameId = window.requestAnimationFrame(tick);
    };
    tick();
  }

  private stopMicMeter(): void {
    if (this.micAnimationFrameId) {
      window.cancelAnimationFrame(this.micAnimationFrameId);
      this.micAnimationFrameId = undefined;
    }
    void this.audioContext?.close();
    this.audioContext = undefined;
    this.micAnalyser = undefined;
    this.micLevel = 0;
  }

  private loadCallHistory(): void {
    this.hasCallHistory = false;
    this.callHistoryDate = '';
    this.callHistoryTime = '';

    this.videoCallService.getHistoryWithContact(this.activeDirectContactId).subscribe({
      next: calls => this.applyLatestEndedCall(calls),
      error: () => {
        this.hasCallHistory = false;
      }
    });
  }

  private loadDirectMessages(): void {
    if (!this.activeDirectContactId) {
      this.directMessages = [];
      return;
    }
    this.directMessageService.getMessagesWithContact(this.activeDirectContactId).subscribe({
      next: messages => this.directMessages = messages.map(message => this.toDirectMessageView(message)),
      error: () => this.directMessages = []
    });
  }

  private loadDirectMessagingOverview(keepSelection = true): void {
    this.directMessageService.getConversations().subscribe({
      next: conversations => {
        this.videoCallService.getHistory().subscribe({
          next: calls => {
            this.allVideoCalls = calls;
            this.directContacts = this.buildDirectContacts(conversations, calls);
            if (keepSelection && this.selectedDirectContact) {
              this.selectedDirectContact = this.directContacts.find(contact => contact.id === this.selectedDirectContact?.id) || this.selectedDirectContact;
            }
            if (!this.selectedDirectContact) {
              this.selectedDirectContact = this.directContacts[0] || this.profileContact();
            }
            this.loadDirectMessages();
            this.loadCallHistory();
          },
          error: () => {
            this.directContacts = this.buildDirectContacts(conversations, []);
            this.selectedDirectContact = this.selectedDirectContact || this.directContacts[0] || this.profileContact();
            this.loadDirectMessages();
            this.loadCallHistory();
          }
        });
      },
      error: () => {
        this.directContacts = [this.profileContact()];
        this.selectedDirectContact = this.selectedDirectContact || this.directContacts[0];
        this.loadDirectMessages();
        this.loadCallHistory();
      }
    });
  }

  private buildDirectContacts(conversations: DirectConversationResponse[], calls: VideoCallResponse[]): DirectContact[] {
    const map = new Map<number, DirectContact>();
    const add = (user: UserSummary, lastAt?: string) => {
      const existing = map.get(user.id);
      if (!existing) {
        map.set(user.id, { ...user, lastAt });
        return;
      }
      if (lastAt && (!existing.lastAt || new Date(lastAt) > new Date(existing.lastAt))) {
        existing.lastAt = lastAt;
      }
    };

    conversations.forEach(conversation => add(conversation.contact, conversation.lastMessageAt || conversation.updatedAt || conversation.createdAt));
    calls.forEach(call => {
      const contact = call.initiator.id === this.currentUserId ? call.recipient : call.initiator;
      add(contact, call.endedAt || call.startedAt || call.createdAt || call.updatedAt);
    });
    add(this.profileContact(), undefined);

    return Array.from(map.values()).sort((a, b) =>
      new Date(b.lastAt || 0).getTime() - new Date(a.lastAt || 0).getTime()
    );
  }

  private profileContact(): DirectContact {
    return {
      id: this.profile.userId,
      fullName: this.profile.fullName,
      email: this.profile.email,
      presenceStatus: this.profile.presenceStatus,
      isOnline: this.profile.isOnline,
      role: 'STUDENT'
    };
  }

  private loadMentoringSettings(): void {
    this.settingsService.getByUser(this.profile.userId).subscribe({
      next: settings => {
        this.willingHelpItems = settings.offerHelpOptions.map(option => this.helpOptionLabel(option));
        this.seekingHelpItems = settings.seekHelpOptions.map(option => this.helpOptionLabel(option));
        this.offeringMentoringItems = settings.offerMentoringGoals.map(goal => this.mentoringGoalLabel(goal));
        this.seekingMentoringItems = settings.seekMentoringGoals.map(goal => this.mentoringGoalLabel(goal));
      },
      error: () => {
        this.willingHelpItems = [];
        this.seekingHelpItems = [];
        this.offeringMentoringItems = [];
        this.seekingMentoringItems = [];
      }
    });
  }

  private applyLatestEndedCall(calls: VideoCallResponse[]): void {
    const endedCall = calls.find(call => call.status === 'ENDED' && (call.endedAt || call.updatedAt || call.createdAt));
    if (!endedCall) {
      this.hasCallHistory = false;
      return;
    }

    const date = new Date(endedCall.endedAt || endedCall.updatedAt || endedCall.createdAt || Date.now());
    const month = date.toLocaleString('en-US', { month: 'short' });
    this.callHistoryDate = `${date.getDate()} ${month}`;
    this.callHistoryTime = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
    this.hasCallHistory = true;
  }

  private persistCurrentVideoCallOnExit(): void {
    const callId = this.currentVideoCallId;
    if (!callId || this.videoMeetingStep === 'ended') {
      return;
    }

    if (this.videoMeetingStep === 'call') {
      this.videoCallWebRtc.endActiveCall();
      return;
    }

    this.videoCallService.cancel(callId).subscribe({ error: () => undefined });
  }

  private toDirectMessageView(message: DirectMessageResponse): DirectMessage {
    return {
      id: message.id,
      author: message.sender.id === this.currentUserId ? 'me' : 'contact',
      text: message.body,
      attachment: message.attachmentName,
      attachmentContentType: message.attachmentContentType,
      attachmentDataBase64: message.attachmentDataBase64,
      attachmentDownloadUrl: message.attachmentDownloadUrl
    };
  }

  private clearMessageAttachment(): void {
    this.attachedFileName = '';
    this.attachedFileContentType = '';
    this.attachedFileDataBase64 = '';
    this.attachedFileLoading = false;
  }

  private clearDirectMessageAttachment(): void {
    this.dmAttachmentName = '';
    this.dmAttachmentContentType = '';
    this.dmAttachmentDataBase64 = '';
    this.dmAttachmentLoading = false;
  }

  private readFileAsBase64(file: File, assign: (value: string) => void, done?: () => void, fail?: () => void): void {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      assign(result.includes(',') ? result.split(',').pop() || '' : result);
      done?.();
    };
    reader.onerror = () => fail?.();
    reader.readAsDataURL(file);
  }

  private base64ToBlob(value: string, contentType: string): Blob {
    const binary = window.atob(value);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index);
    }
    return new Blob([bytes], { type: contentType });
  }

  private backendErrorMessage(error: unknown, fallback: string): string {
    const response = error as { error?: { message?: string }; message?: string };
    return response.error?.message || response.message || fallback;
  }

  private moderateMessageBeforeSend(text: string, onSafe: () => void): void {
    if (!text.trim()) {
      onSafe();
      return;
    }
    this.isMessageModerating = true;
    this.studentAiAssistantService.moderate({ text, context: 'PROFILE_MESSAGE' }).subscribe({
      next: result => {
        this.isMessageModerating = false;
        this.messageModeration = result;
        if (!result.safeToSend) {
          this.showNotice(result.warnings[0] || 'Message bloque par la detection de contenu sensible.');
          return;
        }
        onSafe();
      },
      error: () => {
        this.isMessageModerating = false;
        this.showNotice('Impossible de verifier le message avec la detection IA. Message non envoye.');
      }
    });
  }

  private moderateDirectMessageBeforeSend(text: string, onSafe: () => void): void {
    if (!text.trim()) {
      onSafe();
      return;
    }
    this.isDirectMessageModerating = true;
    this.studentAiAssistantService.moderate({ text, context: 'DIRECT_MESSAGE' }).subscribe({
      next: result => {
        this.isDirectMessageModerating = false;
        this.directMessageModeration = result;
        if (!result.safeToSend) {
          this.showNotice(result.warnings[0] || 'Message direct bloque par la detection de contenu sensible.');
          return;
        }
        onSafe();
      },
      error: () => {
        this.isDirectMessageModerating = false;
        this.showNotice('Impossible de verifier le message direct avec la detection IA. Message non envoye.');
      }
    });
  }

  private recordInteraction(type: InteractionType, summary: string): void {
    this.interactionService.record({
      targetUserId: this.activeDirectContactId,
      targetMentorProfileId: this.activeDirectContactId === this.profile.userId ? this.profile.mentorProfileId : undefined,
      type,
      summary
    }).subscribe({ error: () => undefined });
  }

  private get currentUserId(): number {
    return this.authService.getCurrentUserId();
  }

  private toProfileView(mentor: MentorProfileResponse): StudentProfileView {
    return {
      id: mentor.id ?? mentor.user.id,
      userId: mentor.user.id,
      mentorProfileId: mentor.id ?? mentor.user.id,
      fullName: mentor.user.fullName,
      roleLabel: mentor.jobTitle || this.roleLabel(mentor.user.role),
      email: mentor.user.email,
      presenceStatus: mentor.user.presenceStatus,
      isOnline: mentor.user.isOnline,
      fieldOfStudy: mentor.fieldOfStudy || mentor.industry?.name || 'Engineering',
      institutionProgram: mentor.institutionProgram || `${mentor.company?.name || 'Esprit'} - ${mentor.jobFunction?.name || 'Program'}`
    };
  }

  private fallbackProfile(id: number): StudentProfileView {
    return this.defaultProfile(id, 'Profile unavailable');
  }

  private defaultProfile(id: number, fullName: string): StudentProfileView {
    return {
      id,
      userId: id,
      mentorProfileId: id,
      fullName,
      roleLabel: 'Student',
      email: '',
      presenceStatus: 'OFFLINE',
      isOnline: false,
      fieldOfStudy: '',
      institutionProgram: ''
    };
  }

  private roleLabel(role: string): string {
    if (role === 'ALUMNI') {
      return 'Alumni';
    }
    if (role === 'TEACHER') {
      return 'Teacher/Staff';
    }
    return role === 'STUDENT' ? 'Student' : 'Company';
  }

  private helpOptionLabel(option: string): string {
    const labels: Record<string, string> = {
      INTRODUCTION_TO_CONNECTIONS: 'Introduction to connections',
      ANSWER_INDUSTRY_QUESTIONS: 'Answer industry specific questions',
      OPEN_DOORS_AT_WORKPLACE: 'Open doors at workplace',
      MEET_FOR_COFFEE: 'Meet for coffee'
    };
    return labels[option] || option;
  }

  private mentoringGoalLabel(goal: string): string {
    const labels: Record<string, string> = {
      MENTOR_YOUNG_PROFESSIONAL: 'Mentor a young professional',
      MENTOR_STUDENT: 'Mentor a student',
      CAREER_ADVICE: 'Career advice',
      RESUME_REVIEW: 'Resume review',
      INTERNSHIP: 'Internship'
    };
    return labels[goal] || goal;
  }
}

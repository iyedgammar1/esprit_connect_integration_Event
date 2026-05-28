import { Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { Subscription, catchError, forkJoin, of } from 'rxjs';
import {
  AppUserResponse,
  AiCoachResponse,
  DirectConversationResponse,
  DirectMessageResponse,
  DirectMessageRequest,
  MessageModerationResponse,
  NotificationActor,
  NotificationResponse,
  PresenceStatus,
  UserSummary,
  VideoCallResponse
} from '../models/monitoring.models';
import { MentoringAuthService as AuthService } from '../services/mentoring-auth.service';
import { DirectMessageService } from '../services/direct-message.service';
import { NotificationService } from '../services/notification.service';
import { StudentAiAssistantService } from '../services/student-ai-assistant.service';
import { UserService } from '../services/user.service';
import {
  PresenceRealtimeEvent,
  TypingRealtimeEvent,
  VideoCallSignalingService
} from '../services/video-call-signaling.service';
import { VideoCallService } from '../services/video-call.service';
import { VideoCallWebRtcService } from '../services/video-call-webrtc.service';

type MessageFilter = 'all' | 'unread';
interface TimelineItem {
  type: 'message' | 'call' | 'day';
  date: Date;
  dayLabel?: string;
  message?: DirectMessageResponse;
  call?: VideoCallResponse;
}

interface MessageContact extends UserSummary {
  lastAt?: string;
  lastMessage?: DirectMessageResponse;
  unreadCount?: number;
}

@Component({
  selector: 'app-mentoring-layout',
  templateUrl: './mentoring-layout.component.html',
  styleUrls: ['./mentoring-layout.component.css']
})
export class MentoringLayoutComponent implements OnInit, OnDestroy {
  @ViewChild('dmTimeline') private dmTimeline?: ElementRef<HTMLDivElement>;

  expanded = true;
  isMessagesOpen = false;
  openMenus: Record<string, boolean> = {};

  toggleMenu(key: string): void {
    this.openMenus[key] = !this.openMenus[key];
  }

  openResources(): void {
    const params = this.buildModuleSessionParams();
    if (!params) return;
    window.location.href = `http://localhost:4203/?${params.toString()}`;
  }

  openEvents(path: string = '/events'): void {
    const params = this.buildModuleSessionParams();
    if (!params) return;
    window.location.href = `http://localhost:4204${path}?${params.toString()}`;
  }

  private buildModuleSessionParams(): URLSearchParams | null {
    const token = this.authService.getToken();
    if (!token) {
      this.router.navigate(['/login']);
      return null;
    }
    const user = this.authService.getCurrentUserSnapshot();
    const role = user?.role ?? 'STUDENT';
    const email = user?.email ?? '';
    const fullName = user?.fullName ?? '';
    const userId = String(user?.id ?? '');
    return new URLSearchParams({
      token,
      role,
      email,
      fullName,
      userId,
      user: JSON.stringify({ role, email, fullName, userId })
    });
  }
  isNotificationsOpen = false;
  isMenuOpen = false;
  newMessageMode = false;
  messageFilter: MessageFilter = 'all';
  messageSearch = '';
  newRecipientSearch = '';
  composer = '';
  attachmentName = '';
  attachmentContentType = '';
  attachmentDataBase64 = '';
  attachmentLoading = false;
  notice = '';
  visibleMessageLimit = 30;
  selectedMessagesPage = 0;
  selectedMessagesHasMore = false;
  editingMessageId?: number;
  editingBody = '';
  typingContactId?: number;
  notificationSoundEnabled = true;
  aiCoach?: AiCoachResponse;
  aiModeration?: MessageModerationResponse;
  isAiCoachLoading = false;
  isModeratingMessage = false;

  currentUser?: AppUserResponse;
  conversations: DirectConversationResponse[] = [];
  calls: VideoCallResponse[] = [];
  users: AppUserResponse[] = [];
  contacts: MessageContact[] = [];
  selectedContact?: MessageContact;
  selectedMessages: DirectMessageResponse[] = [];
  notifications: NotificationResponse[] = [];

  private notificationTimer?: number;
  private presenceIdleTimer?: number;
  private typingResetTimer?: number;
  private composerTypingTimer?: number;
  private readonly subscriptions = new Subscription();
  private presenceUserId?: number;
  private currentPresence: PresenceStatus = 'OFFLINE';
  private readonly presenceIdleMs = 5 * 60 * 1000;
  private readonly activityEvents = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'];
  private readonly activityHandler = () => this.handleUserActivity();
  private readonly visibilityHandler = () => this.handleVisibilityChange();
  private readonly beforeUnloadHandler = () => this.videoCallSignaling.sendPresence('OFFLINE');
  private lastUnreadNotificationsCount = 0;

  constructor(
    private router: Router,
    private authService: AuthService,
    private directMessageService: DirectMessageService,
    private notificationService: NotificationService,
    private studentAiAssistantService: StudentAiAssistantService,
    private videoCallService: VideoCallService,
    private videoCallWebRtc: VideoCallWebRtcService,
    private videoCallSignaling: VideoCallSignalingService,
    private userService: UserService
  ) {}

  ngOnInit(): void {
    this.subscriptions.add(this.videoCallSignaling.presence$.subscribe(event => this.applyPresenceEvent(event)));
    this.subscriptions.add(this.videoCallSignaling.typing$.subscribe(event => this.handleTypingEvent(event)));
    this.authService.restoreSession().subscribe(user => {
      if (user) {
        this.currentUser = user;
        this.startPresenceSession(user.id);
      }
      if (this.isMessagesOpen && this.selectedContact) {
        this.reloadSelectedMessages();
      }
    });
    this.authService.currentUser$.subscribe(user => {
      if (user) {
        this.currentUser = user;
        this.startPresenceSession(user.id);
        if (this.isMessagesOpen && this.selectedContact) {
          this.reloadSelectedMessages();
        }
      }
    });
    this.loadNotifications();
    this.notificationTimer = window.setInterval(() => this.loadNotifications(), 15000);
  }

  ngOnDestroy(): void {
    if (this.notificationTimer) {
      window.clearInterval(this.notificationTimer);
    }
    this.stopPresenceSession();
    this.subscriptions.unsubscribe();
    this.clearTypingTimers();
  }

  get isDirectoryActive(): boolean {
    return this.router.url.startsWith('/mentoring/mentors');
  }

  get isMentoringActive(): boolean {
    return this.router.url.startsWith('/mentoring');
  }

  get filteredContacts(): MessageContact[] {
    const term = this.normalize(this.messageSearch);
    return this.contacts.filter(contact => {
      const lastMessage = contact.lastMessage?.body || '';
      const matchesTerm = !term || this.normalize(contact.fullName).includes(term) || this.normalize(lastMessage).includes(term);
      const matchesFilter = this.messageFilter === 'all' || !!contact.unreadCount;
      return matchesTerm && matchesFilter;
    });
  }

  get filteredUsers(): AppUserResponse[] {
    const term = this.normalize(this.newRecipientSearch);
    return this.users
      .filter(user => user.id !== this.currentUserId)
      .filter(user => !term || this.normalize(user.fullName).includes(term) || this.normalize(user.email).includes(term))
      .slice(0, 8);
  }

  get selectedCalls(): VideoCallResponse[] {
    if (!this.selectedContact) {
      return [];
    }
    return this.calls.filter(call => this.isCallWith(call, this.selectedContact!.id));
  }

  get timeline(): TimelineItem[] {
    const messages = this.visibleMessages.map(message => ({
      type: 'message' as const,
      message,
      date: new Date(message.createdAt || message.updatedAt || Date.now())
    }));
    const calls = this.selectedCalls.map(call => ({
      type: 'call' as const,
      call,
      date: new Date(call.endedAt || call.startedAt || call.createdAt || Date.now())
    }));
    return this.withDaySeparators([...calls, ...messages].sort((a, b) => a.date.getTime() - b.date.getTime()));
  }

  get visibleMessages(): DirectMessageResponse[] {
    if (this.selectedMessages.length <= this.visibleMessageLimit) {
      return this.selectedMessages;
    }
    return this.selectedMessages.slice(this.selectedMessages.length - this.visibleMessageLimit);
  }

  get canLoadOlderMessages(): boolean {
    return this.selectedMessagesHasMore;
  }

  get isSelectedContactTyping(): boolean {
    return !!this.selectedContact && this.typingContactId === this.selectedContact.id;
  }

  get currentUserId(): number {
    return this.currentUser?.id || this.authService.getCurrentUserId();
  }

  switchTestUser(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  get unreadNotificationsCount(): number {
    return this.notifications.filter(notification => notification.status === 'UNREAD').length;
  }

  openMessages(): void {
    this.isMessagesOpen = true;
    this.isNotificationsOpen = false;
    this.loadMessagingData();
  }

  closeMessages(): void {
    this.isMessagesOpen = false;
    this.isMenuOpen = false;
    this.newMessageMode = false;
    this.notice = '';
  }

  toggleMessageMenu(): void {
    this.isMenuOpen = !this.isMenuOpen;
  }

  setMessageFilter(filter: MessageFilter): void {
    this.messageFilter = filter;
    this.isMenuOpen = false;
  }

  openNewMessage(): void {
    this.newMessageMode = true;
    this.selectedContact = undefined;
    this.selectedMessages = [];
    this.newRecipientSearch = '';
    this.isMenuOpen = false;
  }

  selectContact(contact: MessageContact): void {
    this.selectedContact = contact;
    this.newMessageMode = false;
    this.notice = '';
    this.visibleMessageLimit = 30;
    this.selectedMessagesPage = 0;
    this.selectedMessagesHasMore = false;
    this.cancelMessageEdit();
    this.reloadSelectedMessages();
  }

  backToConversationList(): void {
    this.stopComposerTyping();
    this.selectedContact = undefined;
    this.selectedMessages = [];
    this.newMessageMode = false;
    this.cancelMessageEdit();
  }

  private reloadSelectedMessages(): void {
    if (!this.selectedContact) {
      this.selectedMessages = [];
      return;
    }
    this.directMessageService.getMessagesWithContact(this.selectedContact.id, 0, this.visibleMessageLimit).subscribe({
      next: messages => {
        this.selectedMessages = messages;
        this.selectedMessagesPage = 0;
        this.selectedMessagesHasMore = messages.length === this.visibleMessageLimit;
        this.selectedContact = { ...this.selectedContact!, unreadCount: 0 };
        this.contacts = this.contacts.map(contact => contact.id === this.selectedContact?.id ? this.selectedContact! : contact);
        this.scheduleScrollToBottom();
      },
      error: () => this.selectedMessages = []
    });
  }

  startNewConversation(user: AppUserResponse): void {
    this.selectContact({
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      avatarUrl: user.avatarUrl,
      presenceStatus: user.presenceStatus,
      isOnline: user.isOnline,
      locationCity: user.locationCity,
      locationCountry: user.locationCountry
    });
  }

  canSendMessage(): boolean {
    return !!this.selectedContact
      && !this.attachmentLoading
      && !this.isModeratingMessage
      && (!!this.composer.trim() || !!this.attachmentDataBase64);
  }

  sendMessage(): void {
    if (!this.selectedContact || !this.canSendMessage()) {
      return;
    }
    const payload: DirectMessageRequest = {
      recipientId: this.selectedContact.id,
      body: this.composer.trim() || `Attachment: ${this.attachmentName}`,
      attachmentName: this.attachmentName || undefined,
      attachmentContentType: this.attachmentContentType || undefined,
      attachmentDataBase64: this.attachmentDataBase64 || undefined
    };
    this.moderateBeforeSend(payload.body, () => this.submitMessage(payload));
  }

  requestAiCoach(): void {
    if (!this.selectedContact || this.isAiCoachLoading) {
      return;
    }
    this.isAiCoachLoading = true;
    this.studentAiAssistantService.coach({
      context: 'DIRECT_MESSAGE',
      recipientId: this.selectedContact.id,
      draftMessage: this.composer,
      topic: this.selectedContact.fullName
    }).subscribe({
      next: response => {
        this.aiCoach = response;
        this.isAiCoachLoading = false;
        if (!this.composer.trim() && response.suggestedMessage) {
          this.composer = response.suggestedMessage;
        }
      },
      error: () => {
        this.isAiCoachLoading = false;
        this.notice = 'Coach IA indisponible pour le moment.';
      }
    });
  }

  applyAiSuggestionToComposer(): void {
    if (this.aiCoach?.suggestedMessage) {
      this.composer = this.aiCoach.suggestedMessage;
    }
  }

  private submitMessage(payload: DirectMessageRequest): void {
    this.directMessageService.send(payload).subscribe({
      next: message => {
        this.selectedMessages = [...this.selectedMessages, message];
        this.composer = '';
        this.aiCoach = undefined;
        this.aiModeration = undefined;
        this.clearAttachment();
        this.notice = `Message sent to ${this.selectedContact?.fullName}.`;
        this.stopComposerTyping();
        this.scheduleScrollToBottom();
        this.loadMessagingData(false);
      },
      error: error => this.notice = this.backendErrorMessage(error, 'Impossible d envoyer le message.')
    });
  }

  handleAttachment(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      this.clearAttachment();
      return;
    }
    this.attachmentName = file.name;
    this.attachmentContentType = file.type || 'application/octet-stream';
    this.attachmentLoading = true;
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      this.attachmentDataBase64 = result.includes(',') ? result.split(',').pop() || '' : result;
      this.attachmentLoading = false;
    };
    reader.onerror = () => {
      this.notice = 'Impossible de lire cette piece jointe.';
      this.clearAttachment();
    };
    reader.readAsDataURL(file);
  }

  attachmentUrl(message: DirectMessageResponse): string {
    return `data:${message.attachmentContentType || 'application/octet-stream'};base64,${message.attachmentDataBase64 || ''}`;
  }

  openAttachment(message: DirectMessageResponse): void {
    if (message.attachmentDataBase64) {
      const blob = this.base64ToBlob(message.attachmentDataBase64, message.attachmentContentType || 'application/octet-stream');
      this.openBlob(blob);
      return;
    }
    this.directMessageService.downloadAttachment(message.id).subscribe({
      next: blob => this.openBlob(blob),
      error: () => this.notice = 'Impossible d ouvrir la piece jointe.'
    });
  }

  callLabel(call: VideoCallResponse): string {
    if (call.status === 'CANCELLED') {
      return call.recipient.id === this.currentUserId ? 'Appel manque' : 'Appel refuse';
    }
    if (call.status === 'REQUESTED') {
      return 'En attente';
    }
    if (call.status === 'JOINED') {
      return 'En cours';
    }
    return 'Termine';
  }

  callTitle(call: VideoCallResponse): string {
    const contact = call.initiator.id === this.currentUserId ? call.recipient : call.initiator;
    return `Appel video avec ${contact.fullName}`;
  }

  callMeta(call: VideoCallResponse): string {
    const date = this.formatFullDate(call.endedAt || call.startedAt || call.createdAt);
    const duration = call.durationSeconds ? ` · Duree : ${this.formatDuration(call.durationSeconds)}` : '';
    return `${this.callLabel(call)} · ${date}${duration}`;
  }

  formatFullDate(value?: string | Date): string {
    if (!value) {
      return '';
    }
    const date = value instanceof Date ? value : new Date(value);
    const day = date.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const time = date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    return `${day} à ${time}`;
  }

  dayLabel(value: Date): string {
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);
    if (this.sameDay(value, today)) {
      return 'Aujourd\'hui';
    }
    if (this.sameDay(value, yesterday)) {
      return 'Hier';
    }
    return value.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  }

  startCall(contact = this.selectedContact): void {
    if (!contact) {
      return;
    }
    if (contact.id === this.currentUserId) {
      this.notice = 'Impossible de demarrer un appel avec vous-meme.';
      return;
    }
    if (this.hasActiveCallWith(contact.id)) {
      this.notice = `Un appel est deja en attente ou en cours avec ${contact.fullName}.`;
      return;
    }
    this.videoCallService.start({
      recipientId: contact.id,
      displayName: this.currentUser?.fullName || 'Esprit user'
    }).subscribe({
      next: call => {
        this.calls = [call, ...this.calls];
        this.notice = `Appel lance le ${this.formatFullDate(call.createdAt || new Date())}`;
        void this.videoCallWebRtc.startOutgoingCall(
          call,
          contact.fullName,
          this.currentUser?.fullName || 'Esprit user',
          () => {
            this.loadMessagingData(false);
            this.reloadSelectedMessages();
          }
        );
      },
      error: error => this.notice = this.backendErrorMessage(error, 'Impossible de demarrer l appel.')
    });
  }

  toggleNotifications(): void {
    this.isNotificationsOpen = !this.isNotificationsOpen;
    if (this.isNotificationsOpen) {
      this.loadNotifications();
    }
  }

  notificationActor(notification: NotificationResponse): NotificationActor {
    return notification.sender || {
      userId: notification.senderUserId,
      displayName: notification.senderName,
      presenceStatus: 'OFFLINE',
      isOnline: false
    };
  }

  notificationDate(notification: NotificationResponse): string {
    return notification.createdAt ? this.formatFullDate(notification.createdAt) : '';
  }

  notificationTypeLabel(notification: NotificationResponse): string {
    if (notification.type === 'SCHEDULING_INVITATION') {
      return 'Invitation de reunion';
    }
    if (notification.type === 'FOLLOW_REQUEST') {
      return 'Demande de suivi';
    }
    return 'Appel video entrant';
  }

  notificationFollowStatus(notification: NotificationResponse): string {
    const requestStatus = String(notification.metadata?.['requestStatus'] || '');
    if (requestStatus === 'ACCEPTED') {
      return 'ACCEPTED';
    }
    if (requestStatus === 'REJECTED' || requestStatus === 'CANCELLED') {
      return 'DECLINED';
    }
    return notification.followRequestStatus || 'PENDING';
  }

  notificationDisplayMessage(notification: NotificationResponse): string {
    if (notification.type === 'VIDEO_CALL_INCOMING' && notification.status === 'UNREAD') {
      const name = this.notificationActorName(this.notificationActor(notification), notification.senderName);
      return `${name} vous appelle en video`;
    }
    return notification.message;
  }

  notificationReceivedLabel(notification: NotificationResponse): string {
    return notification.createdAt ? `Notification recue le ${this.formatFullDate(notification.createdAt)}` : '';
  }

  acceptNotificationCall(notification: NotificationResponse): void {
    const callId = this.notificationMetadataNumber(notification, 'callId');
    if (!callId) {
      this.notice = 'Aucun appel lie a cette notification.';
      return;
    }
    this.videoCallService.join(callId).subscribe({
      next: updated => {
        this.markNotificationRead(notification);
        this.isNotificationsOpen = false;
        void this.videoCallWebRtc.answerIncomingCall(
          updated,
          this.currentUser?.fullName || 'Esprit user',
          () => {
            this.loadMessagingData(false);
            this.reloadSelectedMessages();
          }
        );
      },
      error: () => this.notice = 'Impossible d accepter l appel.'
    });
  }

  declineNotificationCall(notification: NotificationResponse): void {
    const callId = this.notificationMetadataNumber(notification, 'callId');
    if (!callId) {
      this.notice = 'Aucun appel lie a cette notification.';
      return;
    }
    const remoteUserId = notification.senderUserId || notification.sender?.userId;
    if (remoteUserId) {
      this.videoCallWebRtc.declineIncomingCall(callId, remoteUserId);
    } else {
      this.videoCallService.cancel(callId).subscribe({ error: () => undefined });
    }
    this.markNotificationRead(notification);
  }

  acceptFollowNotification(notification: NotificationResponse): void {
    this.notificationService.acceptFollow(notification.id).subscribe({
      next: updated => this.notifications = this.notifications.map(item => item.id === updated.id ? updated : item),
      error: () => this.notice = 'Impossible d accepter cette demande follow.'
    });
  }

  declineFollowNotification(notification: NotificationResponse): void {
    this.notificationService.declineFollow(notification.id).subscribe({
      next: updated => this.notifications = this.notifications.map(item => item.id === updated.id ? updated : item),
      error: () => this.notice = 'Impossible de refuser cette demande follow.'
    });
  }

  markNotificationRead(notification: NotificationResponse): void {
    if (notification.status === 'READ') {
      return;
    }
    this.notificationService.markAsRead(notification.id).subscribe({
      next: updated => {
        this.notifications = this.notifications.map(item => item.id === updated.id ? updated : item);
      },
      error: () => undefined
    });
  }

  markAllNotificationsRead(): void {
    this.notificationService.markAllAsRead().subscribe({
      next: () => this.notifications = this.notifications.map(notification => ({
        ...notification,
        status: 'READ',
        readAt: notification.readAt || new Date().toISOString()
      })),
      error: () => undefined
    });
  }

  isOnline(actor?: { presenceStatus?: string; isOnline?: boolean }): boolean {
    return !!actor?.isOnline || actor?.presenceStatus === 'ONLINE';
  }

  presenceClass(actor?: { presenceStatus?: string; isOnline?: boolean }): string {
    const status = this.presenceStatusOf(actor);
    return status === 'ONLINE' ? 'online' : status === 'AWAY' ? 'away' : 'offline';
  }

  presenceText(actor?: { presenceStatus?: string; isOnline?: boolean }): string {
    const status = this.presenceStatusOf(actor);
    if (status === 'ONLINE') {
      return 'En ligne';
    }
    if (status === 'AWAY') {
      return 'Absent';
    }
    return 'Hors ligne';
  }

  loadOlderMessages(): void {
    if (!this.selectedContact || !this.selectedMessagesHasMore) {
      return;
    }
    const nextPage = this.selectedMessagesPage + 1;
    this.directMessageService.getMessagesWithContact(this.selectedContact.id, nextPage, this.visibleMessageLimit).subscribe({
      next: messages => {
        this.selectedMessages = [...messages, ...this.selectedMessages];
        this.selectedMessagesPage = nextPage;
        this.selectedMessagesHasMore = messages.length === this.visibleMessageLimit;
      },
      error: () => this.notice = 'Impossible de charger les anciens messages.'
    });
  }

  composerChanged(): void {
    if (!this.selectedContact) {
      return;
    }
    this.videoCallSignaling.sendTyping(this.selectedContact.id, true);
    if (this.composerTypingTimer) {
      window.clearTimeout(this.composerTypingTimer);
    }
    this.composerTypingTimer = window.setTimeout(() => this.stopComposerTyping(), 1400);
  }

  startMessageEdit(message: DirectMessageResponse): void {
    if (!this.canModifyMessage(message)) {
      return;
    }
    this.editingMessageId = message.id;
    this.editingBody = message.body;
  }

  cancelMessageEdit(): void {
    this.editingMessageId = undefined;
    this.editingBody = '';
  }

  saveMessageEdit(message: DirectMessageResponse): void {
    const body = this.editingBody.trim();
    if (!body) {
      return;
    }
    this.directMessageService.update(message.id, body).subscribe({
      next: updated => {
        this.selectedMessages = this.selectedMessages.map(item => item.id === updated.id ? updated : item);
        this.cancelMessageEdit();
        this.loadMessagingData(false);
      },
      error: () => this.notice = 'Impossible de modifier le message.'
    });
  }

  deleteMessage(message: DirectMessageResponse): void {
    if (!this.canModifyMessage(message) || !window.confirm('Supprimer ce message ?')) {
      return;
    }
    this.directMessageService.delete(message.id).subscribe({
      next: () => {
        this.selectedMessages = this.selectedMessages.filter(item => item.id !== message.id);
        this.cancelMessageEdit();
        this.loadMessagingData(false);
      },
      error: () => this.notice = 'Impossible de supprimer le message.'
    });
  }

  canModifyMessage(message: DirectMessageResponse): boolean {
    return message.sender.id === this.currentUserId;
  }

  attachmentKind(message: DirectMessageResponse): string {
    const type = message.attachmentContentType || '';
    const name = message.attachmentName || '';
    if (type.startsWith('image/')) {
      return 'image';
    }
    if (type.includes('pdf') || name.toLowerCase().endsWith('.pdf')) {
      return 'pdf';
    }
    if (type.includes('zip') || /\.(zip|rar|7z)$/i.test(name)) {
      return 'archive';
    }
    if (/\.(sql|json|xml|js|ts|java|css|html)$/i.test(name)) {
      return 'code';
    }
    return 'file';
  }

  isImageAttachment(message: DirectMessageResponse): boolean {
    return !!message.attachmentContentType?.startsWith('image/') && !!message.attachmentDataBase64;
  }

  hasAttachmentPayload(message: DirectMessageResponse): boolean {
    return !!message.attachmentDataBase64 || !!message.attachmentDownloadUrl;
  }

  toggleNotificationSound(): void {
    this.notificationSoundEnabled = !this.notificationSoundEnabled;
  }

  trackContact(_: number, contact: MessageContact): number {
    return contact.id;
  }

  trackUser(_: number, user: AppUserResponse): number {
    return user.id;
  }

  trackTimeline(index: number, item: TimelineItem): string {
    if (item.type === 'day') {
      return `day-${item.dayLabel || index}`;
    }
    return `${item.type}-${item.message?.id || item.call?.id || index}`;
  }

  private loadMessagingData(keepSelection = true): void {
    forkJoin({
      current: this.userService.getCurrent().pipe(catchError(() => of(undefined))),
      conversations: this.directMessageService.getConversations().pipe(catchError(() => of([]))),
      calls: this.videoCallService.getHistory().pipe(catchError(() => of([]))),
      users: this.userService.getAll().pipe(catchError(() => of([])))
    }).subscribe(({ current, conversations, calls, users }) => {
      this.currentUser = current || this.currentUser;
      this.conversations = conversations;
      this.calls = calls;
      this.users = users;
      this.contacts = this.buildContacts(conversations, calls);
      if (keepSelection && this.selectedContact) {
        const refreshed = this.contacts.find(contact => contact.id === this.selectedContact?.id);
        if (refreshed) {
          this.selectedContact = refreshed;
        }
        this.reloadSelectedMessages();
      }
      if (!this.selectedContact && this.contacts.length && !this.newMessageMode && !this.isMobileMessagesView()) {
        this.selectContact(this.contacts[0]);
      }
    });
  }

  private loadNotifications(): void {
    forkJoin({
      current: this.userService.getCurrent().pipe(catchError(() => of(undefined))),
      notifications: this.notificationService.getMine().pipe(catchError(() => of([])))
    }).subscribe(({ current, notifications }) => {
      this.currentUser = current || this.currentUser;
      const unreadCount = notifications.filter(notification => notification.status === 'UNREAD').length;
      if (unreadCount > this.lastUnreadNotificationsCount && this.lastUnreadNotificationsCount > 0) {
        this.playNotificationSound();
      }
      this.lastUnreadNotificationsCount = unreadCount;
      this.notifications = notifications;
    });
  }

  private buildContacts(conversations: DirectConversationResponse[], calls: VideoCallResponse[]): MessageContact[] {
    const map = new Map<number, MessageContact>();
    conversations.forEach(conversation => {
      const contact = conversation.contact;
      map.set(contact.id, {
        ...contact,
        lastMessage: conversation.lastMessage,
        lastAt: conversation.lastMessageAt || conversation.updatedAt || conversation.createdAt,
        unreadCount: conversation.unreadCount || 0
      });
    });
    calls.forEach(call => {
      const contact = call.initiator.id === this.currentUserId ? call.recipient : call.initiator;
      const existing = map.get(contact.id);
      const callAt = call.endedAt || call.startedAt || call.createdAt;
      if (!existing) {
        map.set(contact.id, {
          ...contact,
          lastAt: callAt,
          unreadCount: call.status === 'REQUESTED' && call.recipient.id === this.currentUserId ? 1 : 0
        });
        return;
      }
      if (callAt && (!existing.lastAt || new Date(callAt) > new Date(existing.lastAt))) {
        existing.lastAt = callAt;
      }
      if (call.status === 'REQUESTED' && call.recipient.id === this.currentUserId && !existing.unreadCount) {
        existing.unreadCount = 1;
      }
    });
    return Array.from(map.values()).sort((a, b) =>
      new Date(b.lastAt || 0).getTime() - new Date(a.lastAt || 0).getTime()
    );
  }

  private withDaySeparators(items: TimelineItem[]): TimelineItem[] {
    const result: TimelineItem[] = [];
    let previous = '';
    items.forEach(item => {
      const key = item.date.toDateString();
      if (key !== previous) {
        result.push({ type: 'day', date: item.date, dayLabel: this.dayLabel(item.date) });
        previous = key;
      }
      result.push(item);
    });
    return result;
  }

  private sameDay(first: Date, second: Date): boolean {
    return first.getFullYear() === second.getFullYear()
      && first.getMonth() === second.getMonth()
      && first.getDate() === second.getDate();
  }

  private formatDuration(seconds: number): string {
    const minutes = Math.floor(seconds / 60);
    const remainder = seconds % 60;
    if (!minutes) {
      return `${remainder} s`;
    }
    return `${minutes} min ${remainder} s`;
  }

  private hasActiveCallWith(contactId: number): boolean {
    return this.videoCallWebRtc.snapshot.visible || this.calls.some(call =>
      this.isCallWith(call, contactId) && (call.status === 'REQUESTED' || call.status === 'JOINED')
    );
  }

  private notificationActorName(actor: NotificationActor, fallback?: string): string {
    return actor.displayName || fallback || 'Un utilisateur';
  }

  private presenceStatusOf(actor?: { presenceStatus?: string; isOnline?: boolean }): PresenceStatus {
    if (actor?.isOnline || actor?.presenceStatus === 'ONLINE') {
      return 'ONLINE';
    }
    if (actor?.presenceStatus === 'AWAY') {
      return 'AWAY';
    }
    return 'OFFLINE';
  }

  private applyPresenceEvent(event: PresenceRealtimeEvent): void {
    const isOnline = event.status === 'ONLINE';
    if (this.currentUser?.id === event.userId) {
      this.currentUser = { ...this.currentUser, presenceStatus: event.status, isOnline };
    }
    this.users = this.users.map(user => this.patchAppUserPresence(user, event.userId, event.status));
    this.contacts = this.contacts.map(contact => this.patchSummaryPresence(contact, event.userId, event.status));
    if (this.selectedContact) {
      this.selectedContact = this.patchSummaryPresence(this.selectedContact, event.userId, event.status);
    }
    this.conversations = this.conversations.map(conversation => ({
      ...conversation,
      contact: this.patchSummaryPresence(conversation.contact, event.userId, event.status),
      lastMessage: conversation.lastMessage ? this.patchMessagePresence(conversation.lastMessage, event.userId, event.status) : conversation.lastMessage
    }));
    this.selectedMessages = this.selectedMessages.map(message => this.patchMessagePresence(message, event.userId, event.status));
    this.calls = this.calls.map(call => ({
      ...call,
      initiator: this.patchSummaryPresence(call.initiator, event.userId, event.status),
      recipient: this.patchSummaryPresence(call.recipient, event.userId, event.status)
    }));
    this.notifications = this.notifications.map(notification => ({
      ...notification,
      sender: this.patchNotificationActorPresence(notification.sender, event.userId, event.status),
      receiver: this.patchNotificationActorPresence(notification.receiver, event.userId, event.status)
    }));
  }

  private patchAppUserPresence(user: AppUserResponse, userId: number, status: PresenceStatus): AppUserResponse {
    return user.id === userId ? { ...user, presenceStatus: status, isOnline: status === 'ONLINE' } : user;
  }

  private patchSummaryPresence<T extends UserSummary>(user: T, userId: number, status: PresenceStatus): T {
    return user.id === userId ? { ...user, presenceStatus: status, isOnline: status === 'ONLINE' } as T : user;
  }

  private patchMessagePresence(message: DirectMessageResponse, userId: number, status: PresenceStatus): DirectMessageResponse {
    return {
      ...message,
      sender: this.patchSummaryPresence(message.sender, userId, status),
      recipient: this.patchSummaryPresence(message.recipient, userId, status)
    };
  }

  private patchNotificationActorPresence(actor: NotificationActor | undefined, userId: number, status: PresenceStatus): NotificationActor | undefined {
    if (!actor || actor.userId !== userId) {
      return actor;
    }
    return { ...actor, presenceStatus: status, isOnline: status === 'ONLINE' };
  }

  private handleTypingEvent(event: TypingRealtimeEvent): void {
    if (!this.selectedContact || event.fromUserId !== this.selectedContact.id) {
      return;
    }
    if (!event.isTyping) {
      this.typingContactId = undefined;
      return;
    }
    this.typingContactId = event.fromUserId;
    if (this.typingResetTimer) {
      window.clearTimeout(this.typingResetTimer);
    }
    this.typingResetTimer = window.setTimeout(() => this.typingContactId = undefined, 2600);
  }

  private startPresenceSession(userId: number): void {
    if (!userId || this.presenceUserId === userId) {
      return;
    }
    if (this.presenceUserId) {
      this.stopPresenceSession(false);
    }
    this.presenceUserId = userId;
    this.currentPresence = 'ONLINE';
    this.videoCallSignaling.connect(userId);
    this.videoCallSignaling.sendPresence('ONLINE');
    this.activityEvents.forEach(event => window.addEventListener(event, this.activityHandler, { passive: true }));
    document.addEventListener('visibilitychange', this.visibilityHandler);
    window.addEventListener('beforeunload', this.beforeUnloadHandler);
    this.resetPresenceIdleTimer();
  }

  private stopPresenceSession(disconnect = true): void {
    if (!this.presenceUserId) {
      return;
    }
    this.videoCallSignaling.sendPresence('OFFLINE');
    this.activityEvents.forEach(event => window.removeEventListener(event, this.activityHandler));
    document.removeEventListener('visibilitychange', this.visibilityHandler);
    window.removeEventListener('beforeunload', this.beforeUnloadHandler);
    if (this.presenceIdleTimer) {
      window.clearTimeout(this.presenceIdleTimer);
      this.presenceIdleTimer = undefined;
    }
    this.presenceUserId = undefined;
    this.currentPresence = 'OFFLINE';
    if (disconnect) {
      this.videoCallSignaling.disconnect();
    }
  }

  private handleUserActivity(): void {
    if (!this.presenceUserId) {
      return;
    }
    if (this.currentPresence !== 'ONLINE') {
      this.currentPresence = 'ONLINE';
      this.videoCallSignaling.sendPresence('ONLINE');
    }
    this.resetPresenceIdleTimer();
  }

  private handleVisibilityChange(): void {
    if (document.hidden) {
      this.setCurrentPresence('AWAY');
      return;
    }
    this.handleUserActivity();
  }

  private resetPresenceIdleTimer(): void {
    if (this.presenceIdleTimer) {
      window.clearTimeout(this.presenceIdleTimer);
    }
    this.presenceIdleTimer = window.setTimeout(() => this.setCurrentPresence('AWAY'), this.presenceIdleMs);
  }

  private setCurrentPresence(status: PresenceStatus): void {
    if (!this.presenceUserId || this.currentPresence === status) {
      return;
    }
    this.currentPresence = status;
    this.videoCallSignaling.sendPresence(status);
  }

  private stopComposerTyping(): void {
    if (this.selectedContact) {
      this.videoCallSignaling.sendTyping(this.selectedContact.id, false);
    }
    if (this.composerTypingTimer) {
      window.clearTimeout(this.composerTypingTimer);
      this.composerTypingTimer = undefined;
    }
  }

  private clearTypingTimers(): void {
    if (this.typingResetTimer) {
      window.clearTimeout(this.typingResetTimer);
    }
    if (this.composerTypingTimer) {
      window.clearTimeout(this.composerTypingTimer);
    }
  }

  private scheduleScrollToBottom(): void {
    window.setTimeout(() => {
      if (this.dmTimeline?.nativeElement) {
        this.dmTimeline.nativeElement.scrollTop = this.dmTimeline.nativeElement.scrollHeight;
      }
    });
  }

  private playNotificationSound(): void {
    if (!this.notificationSoundEnabled) {
      return;
    }
    try {
      const audioContext = new AudioContext();
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.frequency.value = 720;
      gain.gain.value = 0.04;
      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.start();
      window.setTimeout(() => {
        oscillator.stop();
        void audioContext.close();
      }, 120);
    } catch {
      // Browser audio can be blocked until the user interacts with the page.
    }
  }

  private toContact(user: UserSummary): MessageContact {
    return {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      avatarUrl: user.avatarUrl,
      presenceStatus: user.presenceStatus,
      isOnline: user.isOnline,
      locationCity: user.locationCity,
      locationCountry: user.locationCountry
    };
  }

  private notificationMetadataNumber(notification: NotificationResponse, key: string): number | undefined {
    const raw = notification.metadata?.[key];
    const value = typeof raw === 'number' ? raw : Number(raw);
    return Number.isFinite(value) && value > 0 ? value : undefined;
  }

  private isCallWith(call: VideoCallResponse, userId: number): boolean {
    return call.initiator.id === userId || call.recipient.id === userId;
  }

  private clearAttachment(): void {
    this.attachmentName = '';
    this.attachmentContentType = '';
    this.attachmentDataBase64 = '';
    this.attachmentLoading = false;
  }

  private base64ToBlob(value: string, contentType: string): Blob {
    const binary = window.atob(value);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index);
    }
    return new Blob([bytes], { type: contentType });
  }

  private openBlob(blob: Blob): void {
    const url = window.URL.createObjectURL(blob);
    window.open(url, '_blank', 'noopener');
    window.setTimeout(() => window.URL.revokeObjectURL(url), 60000);
  }

  private moderateBeforeSend(text: string, onSafe: () => void): void {
    if (!text.trim()) {
      onSafe();
      return;
    }
    this.isModeratingMessage = true;
    this.studentAiAssistantService.moderate({ text, context: 'DIRECT_MESSAGE' }).subscribe({
      next: result => {
        this.isModeratingMessage = false;
        this.aiModeration = result;
        if (!result.safeToSend) {
          this.notice = result.warnings[0] || 'Message bloque par la detection de contenu sensible.';
          return;
        }
        onSafe();
      },
      error: () => {
        this.isModeratingMessage = false;
        this.notice = 'Impossible de verifier le message avec la detection IA. Message non envoye.';
      }
    });
  }

  private backendErrorMessage(error: unknown, fallback: string): string {
    const response = error as { error?: { message?: string }; message?: string };
    return response.error?.message || response.message || fallback;
  }

  private isMobileMessagesView(): boolean {
    return window.matchMedia('(max-width: 760px)').matches;
  }

  private normalize(value?: string): string {
    return (value || '').trim().toLowerCase();
  }
}

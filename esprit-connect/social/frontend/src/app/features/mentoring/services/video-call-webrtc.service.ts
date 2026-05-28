import { Injectable, OnDestroy } from '@angular/core';
import { BehaviorSubject, Subscription } from 'rxjs';
import { VideoCallResponse } from '../models/monitoring.models';
import { MentoringAuthService as AuthService } from './mentoring-auth.service';
import { VideoCallService } from './video-call.service';
import { SignalingMessage, VideoCallSignalingService } from './video-call-signaling.service';
import { MENTORING_API_URL, MENTORING_WS_URL, MENTORING_ICE_SERVERS } from '../mentoring.constants';

export type VideoCallUiStep = 'idle' | 'ready' | 'ringing' | 'active' | 'ended' | 'declined';

export interface VideoCallUiState {
  visible: boolean;
  step: VideoCallUiStep;
  callId?: number;
  meetingId?: string;
  remoteUserId?: number;
  remoteName?: string;
  localName?: string;
  statusLabel?: string;
  elapsedSeconds: number;
  isMicEnabled: boolean;
  isCameraEnabled: boolean;
  hasRemoteVideo: boolean;
  remoteInitials?: string;
  localInitials?: string;
  endedAt?: string;
  endedNotice?: string;
  mediaError?: string;
}

export interface VideoCallMediaElements {
  localVideo?: HTMLVideoElement | null;
  remoteVideo?: HTMLVideoElement | null;
}

const RTC_CONFIG: RTCConfiguration = {
  iceServers: (MENTORING_ICE_SERVERS?.length ? MENTORING_ICE_SERVERS : [
    { urls: 'stun:stun.l.google.com:19302' }
  ]) as RTCIceServer[]
};

const INITIAL_STATE: VideoCallUiState = {
  visible: false,
  step: 'idle',
  elapsedSeconds: 0,
  isMicEnabled: false,
  isCameraEnabled: false,
  hasRemoteVideo: false
};

@Injectable({ providedIn: 'root' })
export class VideoCallWebRtcService implements OnDestroy {
  private readonly stateSubject = new BehaviorSubject<VideoCallUiState>(INITIAL_STATE);
  readonly state$ = this.stateSubject.asObservable();

  private signalingSub?: Subscription;
  private peerConnection?: RTCPeerConnection;
  private localStream?: MediaStream;
  private remoteStream?: MediaStream;
  private mediaElements: VideoCallMediaElements = {};
  private timerId?: number;
  private currentUserId = 1;
  private activeCallId?: number;
  private remoteUserId?: number;
  private role: 'caller' | 'callee' | null = null;
  private pendingIceCandidates: RTCIceCandidateInit[] = [];
  private remoteDescriptionSet = false;
  private onEndedCallback?: () => void;
  private makingOffer = false;

  constructor(
    private authService: AuthService,
    private videoCallService: VideoCallService,
    private signalingService: VideoCallSignalingService
  ) {
    this.signalingSub = this.signalingService.messages$.subscribe(message => {
      void this.handleSignalingMessage(message);
    });
  }

  ngOnDestroy(): void {
    this.signalingSub?.unsubscribe();
    this.cleanupMedia(false);
  }

  get snapshot(): VideoCallUiState {
    return this.stateSubject.value;
  }

  attachMediaElements(elements: VideoCallMediaElements): void {
    this.mediaElements = elements;
    this.bindLocalVideo();
    this.bindRemoteVideo();
  }

  async startOutgoingCall(
    call: VideoCallResponse,
    remoteName: string,
    localName: string,
    onEnded?: () => void
  ): Promise<void> {
    this.onEndedCallback = onEnded;
    this.currentUserId = this.authService.getCurrentUserId();
    this.signalingService.connect(this.currentUserId);
    this.role = 'caller';
    this.activeCallId = call.id;
    this.remoteUserId = call.recipient.id;
    this.patchState({
      visible: true,
      step: 'ready',
      callId: call.id,
      meetingId: call.meetingId,
      remoteUserId: call.recipient.id,
      remoteName,
      localName,
      statusLabel: 'En attente',
      remoteInitials: this.initialsFor(remoteName),
      localInitials: this.initialsFor(localName),
      elapsedSeconds: 0,
      isMicEnabled: false,
      isCameraEnabled: false,
      hasRemoteVideo: false,
      endedAt: undefined,
      endedNotice: undefined,
      mediaError: undefined
    });
  }

  async joinOutgoingCall(onEnded?: () => void): Promise<void> {
    if (!this.activeCallId || !this.remoteUserId) {
      return;
    }
    if (onEnded) {
      this.onEndedCallback = onEnded;
    }
    await this.ensureLocalMedia(true, true);
    this.logPeerState('joinOutgoingCall');
    this.patchState({
      step: 'ringing',
      statusLabel: 'En attente',
      isMicEnabled: this.isTrackEnabled('audio'),
      isCameraEnabled: this.isTrackEnabled('video')
    });
    this.startTimer();
  }

  async answerIncomingCall(call: VideoCallResponse, localName: string, onEnded?: () => void): Promise<void> {
    this.onEndedCallback = onEnded;
    this.currentUserId = this.authService.getCurrentUserId();
    this.signalingService.connect(this.currentUserId);
    this.role = 'callee';
    this.activeCallId = call.id;
    this.remoteUserId = call.initiator.id;
    const remoteName = call.initiator.fullName;

    this.patchState({
      visible: true,
      step: 'ringing',
      callId: call.id,
      meetingId: call.meetingId,
      remoteUserId: call.initiator.id,
      remoteName,
      localName,
      statusLabel: 'En attente',
      remoteInitials: this.initialsFor(remoteName),
      localInitials: this.initialsFor(localName),
      elapsedSeconds: 0,
      isMicEnabled: false,
      isCameraEnabled: false,
      hasRemoteVideo: false,
      endedAt: undefined,
      endedNotice: undefined,
      mediaError: undefined
    });

    await this.ensureLocalMedia(true, true);
    await this.createPeerConnection();
    this.logPeerState('answerIncomingCall');
    this.patchState({
      isMicEnabled: this.isTrackEnabled('audio'),
      isCameraEnabled: this.isTrackEnabled('video')
    });
    this.startTimer();
    this.sendSignaling('CALL_ACCEPTED', {});
  }

  async toggleMic(): Promise<void> {
    const targetEnabled = !this.snapshot.isMicEnabled;
    const audioTrack = this.localStream?.getAudioTracks()[0];

    if (targetEnabled) {
      if (audioTrack?.readyState === 'live') {
        audioTrack.enabled = true;
      } else {
        await this.acquireTrack('audio');
      }
      await this.syncSender('audio');
    } else if (audioTrack) {
      audioTrack.enabled = false;
    }

    this.patchState({ isMicEnabled: this.isTrackEnabled('audio') });
    this.bindLocalVideo();
    this.logPeerState('toggleMic');
  }

  async toggleCamera(): Promise<void> {
    const targetEnabled = !this.snapshot.isCameraEnabled;
    const videoTrack = this.localStream?.getVideoTracks()[0];

    if (targetEnabled) {
      if (videoTrack?.readyState === 'live') {
        videoTrack.enabled = true;
      } else {
        await this.acquireTrack('video');
      }
      await this.syncSender('video');
    } else if (videoTrack) {
      videoTrack.enabled = false;
    }

    this.patchState({ isCameraEnabled: this.isTrackEnabled('video') });
    this.bindLocalVideo();
    this.logPeerState('toggleCamera');
  }

  stopVideo(): void {
    const videoTrack = this.localStream?.getVideoTracks()[0];
    if (videoTrack) {
      videoTrack.enabled = false;
    }
    this.patchState({ isCameraEnabled: false });
    this.bindLocalVideo();
  }

  endActiveCall(): void {
    if (!this.activeCallId || !this.remoteUserId) {
      this.closeOverlay('ended');
      return;
    }

    const durationSeconds = this.snapshot.elapsedSeconds;
    this.sendSignaling('CALL_ENDED', {});
    this.videoCallService.end(this.activeCallId, { durationSeconds }).subscribe({
      next: call => this.closeOverlay('ended', call.endedAt),
      error: () => this.closeOverlay('ended')
    });
  }

  declineIncomingCall(callId: number, remoteUserId: number): void {
    this.currentUserId = this.authService.getCurrentUserId();
    this.signalingService.connect(this.currentUserId);
    this.activeCallId = callId;
    this.remoteUserId = remoteUserId;
    this.sendSignaling('CALL_DECLINED', {});
    this.videoCallService.cancel(callId).subscribe({ error: () => undefined });
  }

  abortOutgoingCall(): void {
    if (this.activeCallId) {
      this.videoCallService.cancel(this.activeCallId).subscribe({ error: () => undefined });
    }
    this.closeOverlay('idle');
  }

  closeOverlay(step: VideoCallUiStep = 'idle', endedAt?: string): void {
    const endedCallback = this.onEndedCallback;
    this.cleanupMedia(true);
    if (step === 'idle') {
      this.stateSubject.next({ ...INITIAL_STATE });
      return;
    }
    const resolvedEndedAt = endedAt || new Date().toISOString();
    this.patchState({
      visible: step === 'ended' || step === 'declined',
      step,
      statusLabel: step === 'declined' ? 'RefusÃ©' : 'TerminÃ©',
      endedAt: resolvedEndedAt,
      endedNotice: step === 'declined' ? 'Appel refusÃ©' : `Appel terminÃ© le ${this.formatFullDate(resolvedEndedAt)}`,
      hasRemoteVideo: false,
      mediaError: undefined
    });
    endedCallback?.();
  }

  private async handleSignalingMessage(message: SignalingMessage): Promise<void> {
    if (!this.activeCallId || message.callId !== this.activeCallId) {
      return;
    }

    switch (message.type) {
      case 'CALL_ACCEPTED':
        if (this.role === 'caller') {
          await this.ensureLocalMedia(true, true);
          await this.createPeerConnection();
          await this.createAndSendOffer();
        }
        break;
      case 'SDP_OFFER':
        if (this.role === 'callee' && !this.remoteDescriptionSet) {
          await this.applyRemoteDescription(message.payload?.['sdp'] as string | undefined, 'offer');
          await this.createAndSendAnswer();
        }
        break;
      case 'SDP_ANSWER':
        if (this.role === 'caller' && !this.remoteDescriptionSet) {
          await this.applyRemoteDescription(message.payload?.['sdp'] as string | undefined, 'answer');
          this.patchState({ step: 'active', statusLabel: 'En cours' });
        }
        break;
      case 'ICE_CANDIDATE':
        await this.addIceCandidate(message.payload?.['candidate'] as RTCIceCandidateInit | undefined);
        break;
      case 'CALL_DECLINED':
        if (this.role === 'caller') {
          this.videoCallService.cancel(this.activeCallId).subscribe({ error: () => undefined });
          this.closeOverlay('declined');
        }
        break;
      case 'CALL_ENDED':
        if (this.snapshot.step === 'ended') {
          return;
        }
        this.videoCallService.end(this.activeCallId, { durationSeconds: this.snapshot.elapsedSeconds }).subscribe({
          next: call => this.closeOverlay('ended', call.endedAt),
          error: () => this.closeOverlay('ended')
        });
        break;
    }
  }

  private async createPeerConnection(): Promise<void> {
    if (this.peerConnection) {
      return;
    }

    this.peerConnection = new RTCPeerConnection(RTC_CONFIG);
    this.remoteStream = new MediaStream();

    this.addLocalTracksToPeerConnection();

    this.peerConnection.ontrack = event => {
      const track = event.track;
      if (!this.remoteStream) {
        this.remoteStream = new MediaStream();
      }
      if (!this.remoteStream.getTracks().some(existing => existing.id === track.id)) {
        this.remoteStream.addTrack(track);
      }
      console.log('[WebRTC] ontrack received', track.kind, event.streams);
      track.onunmute = () => this.updateRemoteVideoState();
      this.updateRemoteVideoState();
    };

    this.peerConnection.onconnectionstatechange = () => {
      console.log('[WebRTC] connection state', this.peerConnection?.connectionState);
      if (this.peerConnection?.connectionState === 'connected') {
        this.patchState({ step: 'active', statusLabel: 'En cours' });
      }
    };

    this.peerConnection.oniceconnectionstatechange = () => {
      console.log('[WebRTC] ice state', this.peerConnection?.iceConnectionState);
    };

    this.peerConnection.onicecandidate = event => {
      if (!event.candidate || !this.remoteUserId || !this.activeCallId) {
        return;
      }
      this.sendSignaling('ICE_CANDIDATE', { candidate: event.candidate.toJSON() });
    };

    this.logPeerState('createPeerConnection');
  }

  private addLocalTracksToPeerConnection(): void {
    if (!this.peerConnection || !this.localStream) {
      return;
    }
    this.localStream.getTracks().forEach(track => {
      const hasSender = this.peerConnection!.getSenders().some(sender => sender.track?.id === track.id);
      if (!hasSender) {
        this.peerConnection!.addTrack(track, this.localStream!);
        console.log('[WebRTC] addTrack', track.kind, track.enabled, track.readyState);
      }
    });
  }

  private async createAndSendOffer(): Promise<void> {
    if (!this.peerConnection || this.makingOffer) {
      return;
    }
    this.makingOffer = true;
    try {
      const offer = await this.peerConnection.createOffer();
      await this.peerConnection.setLocalDescription(offer);
      this.sendSignaling('SDP_OFFER', { sdp: offer.sdp });
      this.patchState({ step: 'ringing', statusLabel: 'En attente' });
      console.log('[WebRTC] signaling state', this.peerConnection.signalingState);
    } finally {
      this.makingOffer = false;
    }
  }

  private async createAndSendAnswer(): Promise<void> {
    if (!this.peerConnection) {
      return;
    }
    const answer = await this.peerConnection.createAnswer();
    await this.peerConnection.setLocalDescription(answer);
    this.sendSignaling('SDP_ANSWER', { sdp: answer.sdp });
    this.patchState({ step: 'active', statusLabel: 'En cours' });
    console.log('[WebRTC] signaling state', this.peerConnection.signalingState);
  }

  private async applyRemoteDescription(sdp?: string, type?: RTCSdpType): Promise<void> {
    if (!sdp || !this.peerConnection || this.remoteDescriptionSet) {
      return;
    }
    const sdpType = type ?? (this.role === 'caller' ? 'answer' : 'offer');
    await this.peerConnection.setRemoteDescription({ type: sdpType, sdp });
    this.remoteDescriptionSet = true;
    await this.flushPendingIceCandidates();
    console.log('[WebRTC] signaling state', this.peerConnection.signalingState);
  }

  private async addIceCandidate(candidate?: RTCIceCandidateInit): Promise<void> {
    if (!candidate || !this.peerConnection) {
      return;
    }
    if (!this.remoteDescriptionSet) {
      this.pendingIceCandidates.push(candidate);
      return;
    }
    try {
      await this.peerConnection.addIceCandidate(candidate);
    } catch {
      // Ignore invalid late ICE candidates.
    }
  }

  private async flushPendingIceCandidates(): Promise<void> {
    const pending = [...this.pendingIceCandidates];
    this.pendingIceCandidates = [];
    for (const candidate of pending) {
      await this.addIceCandidate(candidate);
    }
  }

  private async ensureLocalMedia(audio: boolean, video: boolean): Promise<void> {
    if (audio) {
      const track = this.localStream?.getAudioTracks()[0];
      if (!track || track.readyState !== 'live') {
        await this.acquireTrack('audio');
      } else {
        track.enabled = true;
      }
    }
    if (video) {
      const track = this.localStream?.getVideoTracks()[0];
      if (!track || track.readyState !== 'live') {
        await this.acquireTrack('video');
      } else {
        track.enabled = true;
      }
    }
    if (!audio) {
      this.localStream?.getAudioTracks().forEach(track => {
        track.enabled = false;
      });
    }
    if (!video) {
      this.localStream?.getVideoTracks().forEach(track => {
        track.enabled = false;
      });
    }

    this.addLocalTracksToPeerConnection();
    await this.syncAllSenders();
    this.bindLocalVideo();
    this.logPeerState('ensureLocalMedia');
  }

  private async acquireTrack(kind: 'audio' | 'video'): Promise<void> {
    if (!navigator.mediaDevices?.getUserMedia) {
      this.patchState({ mediaError: 'Le navigateur ne permet pas d acceder au micro ou a la camera.' });
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia(kind === 'audio' ? { audio: true } : { video: true });
      this.mergeTrack(stream.getTracks()[0]);
      this.patchState({ mediaError: undefined });
    } catch {
      const label = kind === 'audio' ? 'micro' : 'camera';
      this.patchState({ mediaError: `Impossible d acceder au ${label}. Verifiez les permissions du navigateur.` });
    }
  }

  private async syncAllSenders(): Promise<void> {
    await this.syncSender('audio');
    await this.syncSender('video');
  }

  private async syncSender(kind: 'audio' | 'video'): Promise<void> {
    if (!this.peerConnection || !this.localStream) {
      return;
    }
    const track = this.localStream.getTracks().find(item => item.kind === kind);
    if (!track) {
      return;
    }
    const sender = this.peerConnection.getSenders().find(item => item.track?.kind === kind);
    if (sender) {
      if (sender.track?.id !== track.id) {
        await sender.replaceTrack(track);
        console.log('[WebRTC] replaceTrack', kind, track.enabled, track.readyState);
      }
    } else {
      this.peerConnection.addTrack(track, this.localStream);
      console.log('[WebRTC] addTrack', kind, track.enabled, track.readyState);
    }
  }

  private mergeTrack(track?: MediaStreamTrack): void {
    if (!track) {
      return;
    }
    if (!this.localStream) {
      this.localStream = new MediaStream();
    }
    this.localStream.getTracks()
      .filter(existing => existing.kind === track.kind)
      .forEach(existing => {
        this.localStream?.removeTrack(existing);
        existing.stop();
      });
    this.localStream.addTrack(track);
  }

  private updateRemoteVideoState(): void {
    const hasRemoteVideo = !!this.remoteStream?.getVideoTracks().some(
      track => track.readyState === 'live'
    );
    console.log(
      '[WebRTC] remote stream tracks',
      this.remoteStream?.getTracks().map(t => `${t.kind}:${t.enabled}:${t.readyState}:${t.muted}`)
    );
    this.patchState({ hasRemoteVideo, step: 'active', statusLabel: 'En cours' });
    this.bindRemoteVideo();
  }

  private bindLocalVideo(): void {
    const video = this.mediaElements.localVideo;
    if (!video || !this.localStream) {
      return;
    }
    if (video.srcObject !== this.localStream) {
      video.srcObject = this.localStream;
    }
    void video.play().catch(() => undefined);
  }

  private bindRemoteVideo(): void {
    const video = this.mediaElements.remoteVideo;
    if (!video || !this.remoteStream) {
      return;
    }
    if (video.srcObject !== this.remoteStream) {
      video.srcObject = this.remoteStream;
    }
    void video.play().catch(() => undefined);
  }

  private sendSignaling(type: SignalingMessage['type'], payload: Record<string, unknown>): void {
    if (!this.activeCallId || !this.remoteUserId) {
      return;
    }
    this.signalingService.send({
      type,
      callId: this.activeCallId,
      fromUserId: this.currentUserId,
      toUserId: this.remoteUserId,
      payload
    });
  }

  private startTimer(): void {
    this.stopTimer();
    this.timerId = window.setInterval(() => {
      this.patchState({ elapsedSeconds: this.snapshot.elapsedSeconds + 1 });
    }, 1000);
  }

  private stopTimer(): void {
    if (this.timerId) {
      window.clearInterval(this.timerId);
      this.timerId = undefined;
    }
  }

  private cleanupMedia(resetCallContext: boolean): void {
    this.stopTimer();
    this.peerConnection?.close();
    this.peerConnection = undefined;
    this.localStream?.getTracks().forEach(track => track.stop());
    this.localStream = undefined;
    this.remoteStream = undefined;
    this.pendingIceCandidates = [];
    this.remoteDescriptionSet = false;
    this.makingOffer = false;
    if (resetCallContext) {
      this.activeCallId = undefined;
      this.remoteUserId = undefined;
      this.role = null;
      this.onEndedCallback = undefined;
    }
  }

  private isTrackEnabled(kind: 'audio' | 'video'): boolean {
    const track = this.localStream?.getTracks().find(item => item.kind === kind);
    return !!track && track.enabled && track.readyState === 'live';
  }

  private patchState(patch: Partial<VideoCallUiState>): void {
    this.stateSubject.next({ ...this.snapshot, ...patch });
  }

  private initialsFor(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (!parts.length) {
      return 'EC';
    }
    return parts.slice(0, 2).map(part => part[0]).join('').toUpperCase();
  }

  private logPeerState(label: string): void {
    console.log(
      `[WebRTC] ${label} local tracks`,
      this.localStream?.getTracks().map(t => `${t.kind}:${t.enabled}:${t.readyState}`)
    );
    console.log('[WebRTC] connection state', this.peerConnection?.connectionState);
    console.log('[WebRTC] ice state', this.peerConnection?.iceConnectionState);
    console.log('[WebRTC] signaling state', this.peerConnection?.signalingState);
  }

  formatTimer(seconds: number): string {
    const minutes = Math.floor(seconds / 60).toString().padStart(2, '0');
    const remainder = (seconds % 60).toString().padStart(2, '0');
    return `${minutes}:${remainder}`;
  }

  private formatFullDate(value: string): string {
    const date = new Date(value);
    const day = date.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const time = date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    return `${day} Ã  ${time}`;
  }
}

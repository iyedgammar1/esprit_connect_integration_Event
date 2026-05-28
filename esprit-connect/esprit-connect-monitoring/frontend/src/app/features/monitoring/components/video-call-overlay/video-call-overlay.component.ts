import { AfterViewInit, ChangeDetectorRef, Component, ElementRef, OnDestroy, ViewChild } from '@angular/core';
import { Subscription } from 'rxjs';
import { VideoCallUiState, VideoCallWebRtcService } from '../../../../core/services/video-call-webrtc.service';

@Component({
  selector: 'app-video-call-overlay',
  templateUrl: './video-call-overlay.component.html',
  styleUrls: ['./video-call-overlay.component.css']
})
export class VideoCallOverlayComponent implements AfterViewInit, OnDestroy {
  @ViewChild('previewVideo') previewVideo?: ElementRef<HTMLVideoElement>;
  @ViewChild('localVideo') localVideo?: ElementRef<HTMLVideoElement>;
  @ViewChild('remoteVideo') remoteVideo?: ElementRef<HTMLVideoElement>;

  state: VideoCallUiState = {
    visible: false,
    step: 'idle',
    elapsedSeconds: 0,
    isMicEnabled: false,
    isCameraEnabled: false,
    hasRemoteVideo: false
  };

  private stateSub?: Subscription;

  constructor(
    public videoCallWebRtc: VideoCallWebRtcService,
    private cdr: ChangeDetectorRef
  ) {}

  ngAfterViewInit(): void {
    this.stateSub = this.videoCallWebRtc.state$.subscribe(state => {
      this.state = state;
      this.cdr.detectChanges();
      this.scheduleAttachElements();
    });
  }

  ngOnDestroy(): void {
    this.stateSub?.unsubscribe();
  }

  get timerDisplay(): string {
    return this.videoCallWebRtc.formatTimer(this.state.elapsedSeconds);
  }

  async joinCall(): Promise<void> {
    await this.videoCallWebRtc.joinOutgoingCall();
    this.scheduleAttachElements();
  }

  toggleMic(): void {
    void this.videoCallWebRtc.toggleMic();
  }

  toggleCamera(): void {
    void this.videoCallWebRtc.toggleCamera();
  }

  stopVideo(): void {
    this.videoCallWebRtc.stopVideo();
  }

  endCall(): void {
    this.videoCallWebRtc.endActiveCall();
  }

  closeEnded(): void {
    this.videoCallWebRtc.closeOverlay('idle');
  }

  cancelReady(): void {
    this.videoCallWebRtc.abortOutgoingCall();
  }

  private scheduleAttachElements(): void {
    window.setTimeout(() => {
      const localEl = this.state.step === 'ready'
        ? this.previewVideo?.nativeElement
        : this.localVideo?.nativeElement;
      this.videoCallWebRtc.attachMediaElements({
        localVideo: localEl ?? null,
        remoteVideo: this.remoteVideo?.nativeElement ?? null
      });
    });
  }
}

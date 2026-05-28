import { Component, OnInit } from '@angular/core';
import { AuthService } from './core/services/auth.service';
import { VideoCallSignalingService } from './core/services/video-call-signaling.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html'
})
export class AppComponent implements OnInit {
  constructor(
    private authService: AuthService,
    private signalingService: VideoCallSignalingService
  ) {}

  ngOnInit(): void {
    this.authService.restoreSession().subscribe(user => {
      if (user) {
        this.signalingService.connect(user.id);
      }
    });

    this.authService.currentUserId$.subscribe(userId => {
      if (userId && this.authService.isLoggedIn()) {
        this.signalingService.connect(userId);
      } else if (!this.authService.isLoggedIn()) {
        this.signalingService.disconnect();
      }
    });
  }
}

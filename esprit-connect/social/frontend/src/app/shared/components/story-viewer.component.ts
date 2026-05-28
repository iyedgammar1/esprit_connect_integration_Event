import {
  Component, EventEmitter, Input, OnDestroy, OnInit, Output, HostListener
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { StoryGroup } from '../../core/models/story.model';
import { StoryService } from '../../core/services/story.service';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';

const STORY_DURATION = 5000; // ms per story

@Component({
  selector: 'app-story-viewer',
  standalone: true,
  imports: [CommonModule],
  template: `
<div class="sv-overlay" (click)="onOverlayClick($event)">

  <!-- Progress bars -->
  <div class="sv-progress-row">
    <div *ngFor="let s of currentGroup.stories; let i = index" class="sv-progress-track">
      <div class="sv-progress-fill"
           [style.width]="getProgressWidth(i)"
           [style.transition]="i === storyIndex ? 'width ' + DURATION + 'ms linear' : 'none'">
      </div>
    </div>
  </div>

  <!-- Header: avatar + name + time + close -->
  <div class="sv-header">
    <div class="d-flex align-items-center gap-2">
      <div class="sv-avatar" [ngClass]="avatarClass">
        {{ currentGroup.authorName.charAt(0).toUpperCase() }}
      </div>
      <div>
        <div style="color:white;font-weight:700;font-size:0.92rem;line-height:1.2">
          {{ currentGroup.authorName }}
        </div>
        <div style="color:rgba(255,255,255,0.65);font-size:0.72rem">
          {{ currentStory.createdAt | date:'d MMM, HH:mm' }}
        </div>
      </div>
    </div>
    <div class="d-flex align-items-center gap-2">
      <!-- Delete own story -->
      <button *ngIf="isOwnStory"
              class="sv-icon-btn" title="Supprimer"
              (click)="deleteCurrentStory()">
        <i class="bi bi-trash"></i>
      </button>
      <!-- Pause / Resume -->
      <button class="sv-icon-btn" (click)="togglePause($event)" [title]="paused ? 'Reprendre' : 'Pause'">
        <i class="bi" [ngClass]="paused ? 'bi-play-fill' : 'bi-pause-fill'"></i>
      </button>
      <!-- Close -->
      <button class="sv-icon-btn" (click)="close()">
        <i class="bi bi-x-lg"></i>
      </button>
    </div>
  </div>

  <!-- Story content -->
  <div class="sv-content"
       [style.background]="currentStory.mediaUrl ? 'black' : (currentStory.backgroundColor || '#ED1C24')">
    <!-- Image / video -->
    <img *ngIf="currentStory.mediaUrl && isImage(currentStory.mediaUrl)"
         [src]="currentStory.mediaUrl" class="sv-media" alt="" />
    <video *ngIf="currentStory.mediaUrl && !isImage(currentStory.mediaUrl)"
           [src]="currentStory.mediaUrl" class="sv-media" autoplay [muted]="true" playsinline></video>
    <!-- Text overlay / only text -->
    <p *ngIf="currentStory.content" class="sv-text">{{ currentStory.content }}</p>
  </div>

  <!-- Left / Right tap zones -->
  <div class="sv-tap-left" (click)="prevStory($event)"></div>
  <div class="sv-tap-right" (click)="nextStory($event)"></div>

  <!-- Group navigation arrows (prev/next user) -->
  <button *ngIf="groupIndex > 0" class="sv-group-btn sv-group-prev" (click)="prevGroup($event)">
    <i class="bi bi-chevron-left"></i>
  </button>
  <button *ngIf="groupIndex < groups.length - 1" class="sv-group-btn sv-group-next" (click)="nextGroup($event)">
    <i class="bi bi-chevron-right"></i>
  </button>

</div>

<style>
.sv-overlay {
  position: fixed; inset: 0; background: #000; z-index: 2000;
  display: flex; flex-direction: column;
  animation: svFadeIn 0.2s ease;
}
@keyframes svFadeIn { from { opacity:0 } to { opacity:1 } }

.sv-progress-row {
  display: flex; gap: 4px; padding: 12px 12px 0;
  position: absolute; top: 0; left: 0; right: 0; z-index: 10;
}
.sv-progress-track {
  flex: 1; height: 3px; background: rgba(255,255,255,0.35);
  border-radius: 2px; overflow: hidden;
}
.sv-progress-fill {
  height: 100%; background: white; width: 0; border-radius: 2px;
}

.sv-header {
  position: absolute; top: 22px; left: 0; right: 0; z-index: 10;
  display: flex; align-items: center; justify-content: space-between;
  padding: 0 12px;
}
.sv-avatar {
  width: 38px; height: 38px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  font-weight: 700; font-size: 0.95rem; color: white;
  border: 2px solid white;
}

.sv-icon-btn {
  width: 34px; height: 34px; border-radius: 50%; border: none;
  background: rgba(255,255,255,0.18); color: white; cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  font-size: 1rem; transition: background 0.15s;
}
.sv-icon-btn:hover { background: rgba(255,255,255,0.3); }

.sv-content {
  position: absolute; inset: 0;
  display: flex; align-items: center; justify-content: center;
}
.sv-media {
  max-width: 100%; max-height: 100%; object-fit: contain;
}
.sv-text {
  position: absolute; bottom: 80px; left: 20px; right: 20px;
  color: white; font-size: 1.3rem; font-weight: 700; text-align: center;
  text-shadow: 0 2px 12px rgba(0,0,0,0.5); margin: 0; line-height: 1.5;
  background: rgba(0,0,0,0.25); padding: 12px 16px; border-radius: 14px;
}

.sv-tap-left, .sv-tap-right {
  position: absolute; top: 0; bottom: 0; width: 35%;
  z-index: 5; cursor: pointer;
}
.sv-tap-left { left: 0; }
.sv-tap-right { right: 0; }

.sv-group-btn {
  position: absolute; top: 50%; transform: translateY(-50%);
  width: 40px; height: 40px; border-radius: 50%;
  background: rgba(255,255,255,0.2); color: white; border: none;
  font-size: 1.1rem; cursor: pointer; z-index: 10;
  display: flex; align-items: center; justify-content: center;
  transition: background 0.15s;
}
.sv-group-btn:hover { background: rgba(255,255,255,0.35); }
.sv-group-prev { left: 8px; }
.sv-group-next { right: 8px; }
</style>
  `
})
export class StoryViewerComponent implements OnInit, OnDestroy {
  @Input() groups: StoryGroup[] = [];
  @Input() initialGroupIndex = 0;
  @Output() closedEvent = new EventEmitter<void>();

  readonly DURATION = STORY_DURATION;

  groupIndex = 0;
  storyIndex = 0;
  paused = false;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private startTime = 0;
  private elapsed = 0;

  constructor(
    private storyService: StoryService,
    private authService: AuthService,
    private toastSvc: ToastService
  ) {}

  ngOnInit(): void {
    this.groupIndex = this.initialGroupIndex;
    this.storyIndex = 0;
    this.markGroupSeen();
    this.startTimer();
  }

  ngOnDestroy(): void { this.clearTimer(); }

  @HostListener('document:keydown', ['$event'])
  onKey(e: KeyboardEvent): void {
    if (e.key === 'ArrowRight') this.nextStory(null);
    if (e.key === 'ArrowLeft') this.prevStory(null);
    if (e.key === 'Escape') this.close();
    if (e.key === ' ') { e.preventDefault(); this.togglePause(null); }
  }

  get currentGroup(): StoryGroup { return this.groups[this.groupIndex]; }
  get currentStory() { return this.currentGroup.stories[this.storyIndex]; }

  get avatarClass(): string {
    return 'av-' + this.currentGroup.authorName.charAt(0).toLowerCase();
  }

  get isOwnStory(): boolean {
    return this.authService.getCurrentUser()?.userId === this.currentGroup.authorId;
  }

  getProgressWidth(i: number): string {
    if (i < this.storyIndex) return '100%';
    if (i > this.storyIndex) return '0%';
    if (this.paused) return this.elapsed / STORY_DURATION * 100 + '%';
    return '100%';
  }

  startTimer(): void {
    this.clearTimer();
    this.startTime = Date.now();
    this.timer = setTimeout(() => this.nextStory(null), STORY_DURATION - this.elapsed);
  }

  clearTimer(): void {
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
  }

  togglePause(e: Event | null): void {
    e?.stopPropagation();
    if (this.paused) {
      this.paused = false;
      this.startTimer();
    } else {
      this.paused = true;
      this.elapsed += Date.now() - this.startTime;
      this.clearTimer();
    }
  }

  nextStory(e: Event | null): void {
    e?.stopPropagation();
    this.elapsed = 0;
    if (this.storyIndex < this.currentGroup.stories.length - 1) {
      this.storyIndex++;
      this.startTimer();
    } else {
      this.nextGroup(e);
    }
  }

  prevStory(e: Event | null): void {
    e?.stopPropagation();
    this.elapsed = 0;
    if (this.storyIndex > 0) {
      this.storyIndex--;
      this.startTimer();
    } else {
      this.prevGroup(e);
    }
  }

  nextGroup(e: Event | null): void {
    e?.stopPropagation();
    if (this.groupIndex < this.groups.length - 1) {
      this.groupIndex++;
      this.storyIndex = 0;
      this.elapsed = 0;
      this.markGroupSeen();
      this.startTimer();
    } else {
      this.close();
    }
  }

  prevGroup(e: Event | null): void {
    e?.stopPropagation();
    if (this.groupIndex > 0) {
      this.groupIndex--;
      this.storyIndex = 0;
      this.elapsed = 0;
      this.startTimer();
    }
  }

  deleteCurrentStory(): void {
    this.storyService.deleteStory(this.currentStory.id).subscribe({
      next: () => {
        this.toastSvc.success('Story supprimée');
        this.currentGroup.stories.splice(this.storyIndex, 1);
        if (this.currentGroup.stories.length === 0) {
          this.groups.splice(this.groupIndex, 1);
          if (this.groups.length === 0) { this.close(); return; }
          this.groupIndex = Math.min(this.groupIndex, this.groups.length - 1);
          this.storyIndex = 0;
        } else {
          this.storyIndex = Math.min(this.storyIndex, this.currentGroup.stories.length - 1);
        }
        this.startTimer();
      }
    });
  }

  close(): void {
    this.clearTimer();
    this.closedEvent.emit();
  }

  onOverlayClick(e: MouseEvent): void {
    if ((e.target as Element).classList.contains('sv-overlay')) this.close();
  }

  private markGroupSeen(): void {
    if (this.groups[this.groupIndex]) {
      this.groups[this.groupIndex].seen = true;
    }
    const seen: number[] = JSON.parse(localStorage.getItem('esp_seen_stories') || '[]');
    const id = this.currentGroup.authorId;
    if (!seen.includes(id)) { seen.push(id); localStorage.setItem('esp_seen_stories', JSON.stringify(seen)); }
  }

  isImage(url: string): boolean {
    return !url.match(/\.(mp4|webm|ogg)(\?.*)?$/i);
  }
}

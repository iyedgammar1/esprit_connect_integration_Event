import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { debounceTime, distinctUntilChanged, Subject, switchMap } from 'rxjs';
import { Post, PageResponse } from '../../core/models/post.model';
import { UserProfile } from '../../core/models/user.model';
import { PostService } from '../../core/services/post.service';
import { UserService } from '../../core/services/user.service';
import { FollowService } from '../../core/services/follow.service';
import { AuthService } from '../../core/services/auth.service';
import { PostCardComponent } from '../../shared/components/post-card.component';

@Component({
  selector: 'app-search',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, PostCardComponent],
  template: `
<div style="min-height:100vh;background:#f1f5f9;padding:24px 16px">
  <div style="max-width:760px;margin:0 auto">

    <!-- Header -->
    <div class="d-flex align-items-center gap-3 mb-4">
      <a routerLink="/feed"
         style="width:36px;height:36px;border-radius:50%;background:#fff;border:1px solid #e2e8f0;
                display:flex;align-items:center;justify-content:center;color:#475569;text-decoration:none">
        <i class="bi bi-arrow-left"></i>
      </a>
      <div class="flex-grow-1">
        <div style="position:relative">
          <i class="bi bi-search" style="position:absolute;left:14px;top:50%;transform:translateY(-50%);color:#94a3b8"></i>
          <input type="text"
                 class="form-control"
                 style="border-radius:24px;padding-left:40px;background:#fff;border:1px solid #e2e8f0;font-size:0.95rem"
                 placeholder="Rechercher des posts, membres…"
                 [(ngModel)]="keyword"
                 (ngModelChange)="onSearch($event)"
                 autofocus />
        </div>
      </div>
    </div>

    <!-- Onglets -->
    <div class="d-flex gap-2 mb-4">
      <button (click)="tab='posts'" class="btn btn-sm rounded-pill px-4"
              [class.btn-danger]="tab==='posts'" [class.btn-outline-secondary]="tab!=='posts'">
        <i class="bi bi-file-post me-1"></i>Publications
      </button>
      <button (click)="tab='users'" class="btn btn-sm rounded-pill px-4"
              [class.btn-danger]="tab==='users'" [class.btn-outline-secondary]="tab!=='users'">
        <i class="bi bi-people me-1"></i>Membres
      </button>
    </div>

    <!-- Loading -->
    <div *ngIf="loading" class="text-center py-5">
      <div class="spinner-border text-danger"></div>
    </div>

    <!-- Posts -->
    <div *ngIf="!loading && tab === 'posts'">
      <p *ngIf="posts.length === 0 && keyword.length >= 2" style="color:#94a3b8;text-align:center;padding:32px">
        Aucun post trouvé pour « {{ keyword }} »
      </p>
      <app-post-card *ngFor="let post of posts" [post]="post"></app-post-card>
    </div>

    <!-- Utilisateurs -->
    <div *ngIf="!loading && tab === 'users'">
      <p *ngIf="users.length === 0 && keyword.length >= 2" style="color:#94a3b8;text-align:center;padding:32px">
        Aucun membre trouvé pour « {{ keyword }} »
      </p>
      <div *ngFor="let user of users"
           style="background:#fff;border-radius:12px;padding:16px;margin-bottom:12px;
                  display:flex;align-items:center;gap:14px;border:1px solid #f1f5f9">
        <div [class]="'ec-avatar av-' + user.fullName.charAt(0).toLowerCase()"
             style="width:48px;height:48px;border-radius:50%;font-size:1.2rem;font-weight:700;
                    display:flex;align-items:center;justify-content:center;flex-shrink:0">
          {{ user.fullName.charAt(0).toUpperCase() }}
        </div>
        <div class="flex-grow-1">
          <div style="font-weight:600;color:#1e293b">{{ user.fullName }}</div>
          <div style="font-size:0.78rem;color:#94a3b8">{{ user.role }} · {{ user.postCount }} posts · {{ user.followersCount }} abonnés</div>
        </div>
        <button *ngIf="authService.isLoggedIn() && authService.getCurrentUser()?.userId !== user.userId"
                (click)="toggleFollow(user)"
                class="btn btn-sm rounded-pill px-3"
                [class.btn-danger]="!user.followedByMe"
                [class.btn-outline-secondary]="user.followedByMe">
          {{ user.followedByMe ? 'Abonné' : 'Suivre' }}
        </button>
      </div>
    </div>

  </div>
</div>
  `
})
export class SearchComponent implements OnInit {
  keyword = '';
  tab: 'posts' | 'users' = 'posts';
  posts: Post[] = [];
  users: UserProfile[] = [];
  loading = false;
  private search$ = new Subject<string>();

  constructor(
    private postService: PostService,
    private userService: UserService,
    private followService: FollowService,
    public authService: AuthService
  ) {}

  ngOnInit(): void {
    this.search$.pipe(
      debounceTime(350),
      distinctUntilChanged()
    ).subscribe(kw => this.runSearch(kw));
  }

  onSearch(kw: string): void {
    this.search$.next(kw);
  }

  private runSearch(kw: string): void {
    if (kw.trim().length < 2) { this.posts = []; this.users = []; return; }
    this.loading = true;
    if (this.tab === 'posts') {
      this.postService.search(kw, 0, 20).subscribe({
        next: r => { this.posts = r.content; this.loading = false; },
        error: () => { this.loading = false; }
      });
    } else {
      this.userService.searchUsers(kw, 0, 20).subscribe({
        next: r => { this.users = r.content; this.loading = false; },
        error: () => { this.loading = false; }
      });
    }
  }

  toggleFollow(user: UserProfile): void {
    this.followService.toggle(user.userId).subscribe({
      next: res => {
        user.followedByMe = res.following;
        user.followersCount = res.followersCount;
      }
    });
  }
}

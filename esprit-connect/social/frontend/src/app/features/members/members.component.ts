import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { UserProfile } from '../../core/models/user.model';
import { UserService } from '../../core/services/user.service';
import { FollowService } from '../../core/services/follow.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-members',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
<div style="min-height:100vh;background:#f1f5f9;padding:24px 16px">
  <div style="max-width:1000px;margin:0 auto">

    <!-- Header -->
    <div style="display:flex;align-items:center;gap:12px;margin-bottom:24px">
      <a routerLink="/feed"
         style="width:36px;height:36px;border-radius:50%;background:#fff;border:1px solid #e2e8f0;
                display:flex;align-items:center;justify-content:center;color:#475569;text-decoration:none;
                flex-shrink:0">
        <i class="bi bi-arrow-left"></i>
      </a>
      <div>
        <h1 style="margin:0;font-size:1.25rem;font-weight:700;color:#1e293b">Membres de la communauté</h1>
        <p style="margin:0;font-size:0.8rem;color:#94a3b8">{{ totalElements }} membres inscrits</p>
      </div>
    </div>

    <!-- Loading skeleton -->
    <div *ngIf="loading" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:16px">
      <div *ngFor="let i of skeletons"
           style="background:#fff;border-radius:12px;height:180px;animation:pulse 1.5s infinite">
      </div>
    </div>

    <!-- Members grid -->
    <div *ngIf="!loading" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:16px">
      <div *ngFor="let m of members" class="member-card">

        <!-- Avatar -->
        <div [class]="'ec-avatar av-' + getAvatarLetter(m.fullName)"
             style="width:60px;height:60px;border-radius:50%;margin:0 auto 10px;font-size:1.4rem;
                    display:flex;align-items:center;justify-content:center;font-weight:700">
          {{ m.fullName.charAt(0).toUpperCase() }}
        </div>

        <!-- Name -->
        <div style="font-weight:600;font-size:0.9rem;color:#1e293b;margin-bottom:2px;
                    white-space:nowrap;overflow:hidden;text-overflow:ellipsis" [title]="m.fullName">
          {{ m.fullName }}
        </div>

        <!-- Role badge -->
        <span [style.background]="roleStyle(m.role).bg"
              [style.color]="roleStyle(m.role).color"
              style="font-size:0.68rem;font-weight:600;padding:2px 8px;border-radius:20px;display:inline-block;margin-bottom:8px">
          {{ roleLabel(m.role) }}
        </span>

        <!-- Post count -->
        <div style="font-size:0.75rem;color:#94a3b8">
          <i class="bi bi-file-text me-1"></i>{{ m.postCount }} publication{{ m.postCount !== 1 ? 's' : '' }}
          <span class="ms-2"><i class="bi bi-people me-1"></i>{{ m.followersCount }} abonnés</span>
        </div>

        <!-- Bouton Follow -->
        <button *ngIf="authService.isLoggedIn() && authService.getCurrentUser()?.userId !== m.userId"
                (click)="toggleFollow(m)"
                style="margin-top:8px;width:100%;padding:5px 0;border-radius:20px;font-size:0.78rem;font-weight:600;
                       cursor:pointer;border:none;transition:all 0.15s"
                [style.background]="m.followedByMe ? '#f1f5f9' : '#ED1C24'"
                [style.color]="m.followedByMe ? '#64748b' : '#fff'">
          {{ m.followedByMe ? '✓ Abonné' : '+ Suivre' }}
        </button>
      </div>
    </div>

    <!-- Load more -->
    <div *ngIf="!loading && hasMore" class="text-center mt-4">
      <button (click)="loadMore()"
              [disabled]="loadingMore"
              style="padding:10px 28px;border-radius:24px;border:none;background:#ED1C24;color:#fff;
                     font-weight:600;font-size:0.85rem;cursor:pointer;transition:opacity .15s"
              [style.opacity]="loadingMore ? '0.6' : '1'">
        <span *ngIf="loadingMore"><i class="bi bi-arrow-repeat me-1" style="animation:spin 1s linear infinite"></i>Chargement…</span>
        <span *ngIf="!loadingMore">Voir plus de membres</span>
      </button>
    </div>

    <!-- Empty state -->
    <div *ngIf="!loading && members.length === 0"
         style="text-align:center;padding:60px 20px;color:#94a3b8">
      <i class="bi bi-people" style="font-size:3rem;display:block;margin-bottom:12px"></i>
      <p style="margin:0">Aucun membre trouvé</p>
    </div>

  </div>
</div>

<style>
@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.4} }
@keyframes spin { to{transform:rotate(360deg)} }
.member-card {
  background: #fff; border-radius: 12px; padding: 20px 16px; text-align: center;
  box-shadow: 0 1px 3px rgba(0,0,0,.06);
  transition: transform .15s, box-shadow .15s;
}
.member-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 6px 20px rgba(0,0,0,.1);
}
</style>
  `
})
export class MembersComponent implements OnInit {
  members: UserProfile[] = [];
  totalElements = 0;
  page = 0;
  totalPages = 1;
  loading = true;
  loadingMore = false;
  readonly skeletons = Array(12).fill(0);

  constructor(
    private userService: UserService,
    private followService: FollowService,
    public authService: AuthService
  ) {}

  ngOnInit(): void {
    this.loadMembers();
  }

  get hasMore(): boolean { return this.page < this.totalPages - 1; }

  private loadMembers(): void {
    this.loading = true;
    this.userService.getUsers(0, 12).subscribe({
      next: res => {
        this.members = res.content;
        this.totalElements = res.totalElements;
        this.totalPages = res.totalPages;
        this.loading = false;
      },
      error: () => { this.loading = false; }
    });
  }

  loadMore(): void {
    if (this.loadingMore || !this.hasMore) return;
    this.loadingMore = true;
    this.page++;
    this.userService.getUsers(this.page, 12).subscribe({
      next: res => {
        this.members = [...this.members, ...res.content];
        this.totalPages = res.totalPages;
        this.loadingMore = false;
      },
      error: () => { this.loadingMore = false; this.page--; }
    });
  }

  getAvatarLetter(name: string): string {
    return (name || 'U').charAt(0).toLowerCase();
  }

  roleLabel(role: string): string {
    const labels: Record<string, string> = {
      ADMIN: 'Admin', STUDENT: 'Étudiant', ALUMNI: 'Alumni', RECRUITER: 'Recruteur'
    };
    return labels[role] ?? role;
  }

  roleStyle(role: string): { bg: string; color: string } {
    const styles: Record<string, { bg: string; color: string }> = {
      ADMIN:     { bg: '#FFF0F0', color: '#ED1C24' },
      STUDENT:   { bg: '#f0f9ff', color: '#0284c7' },
      ALUMNI:    { bg: '#f0fdf4', color: '#16a34a' },
      RECRUITER: { bg: '#fffbeb', color: '#d97706' },
    };
    return styles[role] ?? { bg: '#f1f5f9', color: '#64748b' };
  }

  toggleFollow(member: UserProfile): void {
    this.followService.toggle(member.userId).subscribe({
      next: res => {
        member.followedByMe = res.following;
        member.followersCount = res.followersCount;
      }
    });
  }
}

import { Component, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../../core/services/auth.service';
import { PostService } from '../../core/services/post.service';
import { ToastService } from '../../core/services/toast.service';
import { Post } from '../../core/models/post.model';

interface UserProfile {
  userId: number;
  fullName: string;
  email: string;
  role: string;
  createdAt: string;
  postCount: number;
}

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, DatePipe],
  styles: [`
    .profile-banner {
      background: linear-gradient(135deg, #B01015 0%, #ED1C24 50%, #FF5C64 100%);
      border-radius: 16px 16px 0 0;
      height: 120px;
      position: relative;
    }
    .avatar-wrap {
      position: absolute;
      bottom: -36px;
      left: 28px;
    }
    .profile-avatar {
      width: 80px; height: 80px; border-radius: 50%;
      border: 4px solid white;
      display: flex; align-items: center; justify-content: center;
      font-size: 2rem; font-weight: 700; color: white;
      box-shadow: 0 4px 14px rgba(0,0,0,0.18);
    }
    .stat-box {
      text-align: center;
      padding: 12px 20px;
      border-right: 1px solid #f1f5f9;
    }
    .stat-box:last-child { border-right: none; }
    .stat-num { font-size: 1.4rem; font-weight: 700; color: #1e293b; line-height: 1; }
    .stat-label { font-size: 0.72rem; color: #94a3b8; font-weight: 500;
                  text-transform: uppercase; letter-spacing: 0.05em; margin-top: 3px; }
    .info-row {
      display: flex; align-items: center; gap: 12px;
      padding: 12px 0; border-bottom: 1px solid #f1f5f9;
    }
    .info-row:last-child { border-bottom: none; }
    .info-icon {
      width: 36px; height: 36px; border-radius: 10px;
      background: #FFF5F5; color: #ED1C24;
      display: flex; align-items: center; justify-content: center;
      font-size: 1rem; flex-shrink: 0;
    }
    .field-group { margin-bottom: 1rem; }
    .field-group label {
      display: block; font-size: 0.73rem; font-weight: 600; color: #64748b;
      text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 5px;
    }
    .field-group input {
      width: 100%; padding: 0.65rem 0.85rem;
      border: 1.5px solid #e2e8f0; border-radius: 10px;
      font-size: 0.9rem; color: #1e293b; outline: none;
      transition: all 0.2s; font-family: inherit; background: #fafafa;
    }
    .field-group input:focus { border-color: #ED1C24; background: white; box-shadow: 0 0 0 3px rgba(237,28,36,0.1); }
    .post-mini {
      display: flex; align-items: flex-start; gap: 10px;
      padding: 10px 0; border-bottom: 1px solid #f8fafc;
    }
    .post-mini:last-child { border-bottom: none; }
    .post-type-dot {
      width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; margin-top: 6px;
    }
    .role-badge {
      display: inline-flex; align-items: center; gap: 5px;
      padding: 3px 10px; border-radius: 6px;
      font-size: 0.72rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em;
    }
    .role-STUDENT  { background: #FFF5F5; color: #ED1C24; }
    .role-ALUMNI   { background: #f0fdf4; color: #16a34a; }
    .role-RECRUITER{ background: #fff7ed; color: #ea580c; }
    .role-ADMIN    { background: #fdf4ff; color: #9333ea; }
  `],
  template: `
    <div style="max-width:720px;margin:2rem auto;padding:0 1rem 3rem">

      <!-- Back -->
      <a routerLink="/feed" class="d-inline-flex align-items-center gap-2 mb-3 text-decoration-none"
         style="color:#64748b;font-size:0.875rem">
        <i class="bi bi-arrow-left"></i> Retour au fil
      </a>

      <!-- Loading -->
      <div *ngIf="loading" class="ec-card p-5 text-center">
        <div class="spinner-border" style="color:#ED1C24"></div>
      </div>

      <ng-container *ngIf="!loading && profile">

        <!-- ===== Profile Header Card ===== -->
        <div class="ec-card mb-3" style="overflow:visible">
          <div class="profile-banner">
            <div class="avatar-wrap">
              <div class="profile-avatar" [ngClass]="getAvatarClass(profile.fullName)">
                {{ profile.fullName.charAt(0).toUpperCase() }}
              </div>
            </div>
          </div>

          <div style="padding: 48px 28px 20px">
            <div class="d-flex align-items-start justify-content-between flex-wrap gap-2">
              <div>
                <h4 class="fw-bold mb-1" style="color:#1e293b">{{ profile.fullName }}</h4>
                <div class="d-flex align-items-center gap-2 flex-wrap">
                  <span class="role-badge role-{{ profile.role }}">
                    <i class="bi" [ngClass]="getRoleIcon(profile.role)"></i>
                    {{ getRoleLabel(profile.role) }}
                  </span>
                  <span style="font-size:0.8rem;color:#94a3b8">
                    <i class="bi bi-calendar3 me-1"></i>
                    Membre depuis {{ profile.createdAt | date:'MMMM yyyy' }}
                  </span>
                </div>
              </div>
              <button class="btn btn-outline-primary btn-sm"
                      (click)="showEditForm = !showEditForm">
                <i class="bi bi-pencil me-1"></i>
                {{ showEditForm ? 'Annuler' : 'Modifier le profil' }}
              </button>
            </div>

            <!-- Stats -->
            <div class="d-flex mt-3 pt-3 border-top">
              <div class="stat-box">
                <div class="stat-num">{{ profile.postCount }}</div>
                <div class="stat-label">Publications</div>
              </div>
              <div class="stat-box">
                <div class="stat-num">{{ totalReactions }}</div>
                <div class="stat-label">Réactions reçues</div>
              </div>
              <div class="stat-box">
                <div class="stat-num">{{ totalComments }}</div>
                <div class="stat-label">Commentaires reçus</div>
              </div>
            </div>
          </div>
        </div>

        <!-- ===== Info Card ===== -->
        <div class="ec-card p-3 mb-3" *ngIf="!showEditForm">
          <h6 class="fw-bold mb-2" style="color:#1e293b;font-size:0.9rem">
            <i class="bi bi-person-lines-fill me-2" style="color:#ED1C24"></i>Informations
          </h6>
          <div class="info-row">
            <div class="info-icon"><i class="bi bi-envelope-fill"></i></div>
            <div>
              <div style="font-size:0.72rem;color:#94a3b8;font-weight:600;text-transform:uppercase;letter-spacing:0.05em">Email</div>
              <div style="font-size:0.9rem;color:#1e293b;font-weight:500">{{ profile.email }}</div>
            </div>
          </div>
          <div class="info-row">
            <div class="info-icon"><i class="bi" [ngClass]="getRoleIcon(profile.role)"></i></div>
            <div>
              <div style="font-size:0.72rem;color:#94a3b8;font-weight:600;text-transform:uppercase;letter-spacing:0.05em">Rôle</div>
              <div style="font-size:0.9rem;color:#1e293b;font-weight:500">{{ getRoleLabel(profile.role) }}</div>
            </div>
          </div>
          <div class="info-row">
            <div class="info-icon"><i class="bi bi-hash"></i></div>
            <div>
              <div style="font-size:0.72rem;color:#94a3b8;font-weight:600;text-transform:uppercase;letter-spacing:0.05em">Identifiant</div>
              <div style="font-size:0.9rem;color:#1e293b;font-weight:500">#{{ profile.userId }}</div>
            </div>
          </div>
        </div>

        <!-- ===== Edit Form Card ===== -->
        <div class="ec-card p-4 mb-3 fade-in" *ngIf="showEditForm">
          <h6 class="fw-bold mb-3" style="color:#1e293b;font-size:0.9rem">
            <i class="bi bi-pencil-square me-2" style="color:#ED1C24"></i>Modifier le profil
          </h6>

          <div class="field-group">
            <label>Nom complet</label>
            <input type="text" [(ngModel)]="editName" placeholder="Votre nom complet" />
          </div>

          <hr class="my-3">
          <p class="fw-semibold mb-3" style="font-size:0.82rem;color:#64748b">
            <i class="bi bi-lock me-1"></i>Changer le mot de passe (optionnel)
          </p>

          <div class="field-group">
            <label>Mot de passe actuel</label>
            <input type="password" [(ngModel)]="currentPassword" placeholder="••••••••" />
          </div>
          <div class="field-group">
            <label>Nouveau mot de passe</label>
            <input type="password" [(ngModel)]="newPassword" placeholder="Minimum 8 caractères" />
          </div>
          <div class="field-group">
            <label>Confirmer le nouveau mot de passe</label>
            <input type="password" [(ngModel)]="confirmPassword" placeholder="••••••••" />
          </div>

          <div *ngIf="error" class="alert alert-danger py-2 small rounded-3 mb-3">
            <i class="bi bi-exclamation-circle me-1"></i>{{ error }}
          </div>

          <div class="d-flex gap-2 justify-content-end">
            <button class="btn btn-light btn-sm rounded-pill px-4"
                    (click)="showEditForm = false; error = ''">Annuler</button>
            <button class="btn btn-primary btn-sm rounded-pill px-4"
                    [disabled]="saving" (click)="saveProfile()">
              <span *ngIf="saving" class="spinner-border spinner-border-sm me-1"
                    style="width:12px;height:12px;border-width:2px"></span>
              Enregistrer
            </button>
          </div>
        </div>

        <!-- ===== Recent Posts ===== -->
        <div class="ec-card p-3">
          <div class="d-flex align-items-center justify-content-between mb-3">
            <h6 class="fw-bold mb-0" style="color:#1e293b;font-size:0.9rem">
              <i class="bi bi-journal-text me-2" style="color:#ED1C24"></i>Publications récentes
            </h6>
            <a routerLink="/my-posts" class="btn btn-link btn-sm text-decoration-none p-0"
               style="font-size:0.8rem;color:#ED1C24">Voir tout →</a>
          </div>

          <div *ngIf="posts.length === 0" class="text-center py-4">
            <i class="bi bi-journal-text text-muted" style="font-size:2rem;opacity:0.3"></i>
            <p class="text-muted small mt-2 mb-0">Aucune publication pour l'instant</p>
          </div>

          <div *ngFor="let p of posts" class="post-mini">
            <div class="post-type-dot"
                 [style.background]="p.type==='IMAGE' ? '#16a34a' : p.type==='ARTICLE' ? '#9333ea' : p.type==='JOB_SHARE' ? '#ea580c' : '#ED1C24'">
            </div>
            <div class="flex-grow-1 min-w-0">
              <div style="font-size:0.875rem;color:#1e293b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
                {{ p.content }}
              </div>
              <div class="d-flex align-items-center gap-3 mt-1" style="font-size:0.75rem;color:#94a3b8">
                <span><i class="bi bi-calendar3 me-1"></i>{{ p.createdAt | date:'d MMM y' }}</span>
                <span><i class="bi bi-heart me-1"></i>{{ p.reactionCount }}</span>
                <span><i class="bi bi-chat-dots me-1"></i>{{ p.commentCount }}</span>
              </div>
            </div>
            <a [routerLink]="['/posts', p.id]" style="color:#ED1C24;font-size:0.85rem;flex-shrink:0">
              <i class="bi bi-arrow-right"></i>
            </a>
          </div>
        </div>

      </ng-container>
    </div>
  `
})
export class ProfileComponent implements OnInit {
  profile: UserProfile | null = null;
  posts: Post[] = [];
  loading = true;
  saving = false;

  editName = '';
  currentPassword = '';
  newPassword = '';
  confirmPassword = '';
  showEditForm = false;
  error = '';

  constructor(
    public authService: AuthService,
    private http: HttpClient,
    private postService: PostService,
    private toast: ToastService
  ) {}

  ngOnInit(): void {
    const userId = this.authService.getCurrentUser()?.userId;
    if (!userId) return;

    this.http.get<UserProfile>(`http://localhost:8082/api/users/${userId}`).subscribe({
      next: p => {
        this.profile = p;
        this.editName = p.fullName;
        this.loading = false;
      },
      error: () => { this.loading = false; }
    });

    this.postService.getPostsByUser(userId, 0, 5).subscribe({
      next: page => { this.posts = page.content; }
    });
  }

  get totalReactions(): number {
    return this.posts.reduce((s, p) => s + (p.reactionCount || 0), 0);
  }

  get totalComments(): number {
    return this.posts.reduce((s, p) => s + (p.commentCount || 0), 0);
  }

  saveProfile(): void {
    this.error = '';
    if (this.newPassword && this.newPassword !== this.confirmPassword) {
      this.error = 'Les mots de passe ne correspondent pas';
      return;
    }
    if (this.newPassword && !this.currentPassword) {
      this.error = 'Veuillez saisir votre mot de passe actuel';
      return;
    }
    this.saving = true;
    const userId = this.authService.getCurrentUser()?.userId;

    const body: any = { fullName: this.editName };
    if (this.newPassword) {
      body.currentPassword = this.currentPassword;
      body.newPassword = this.newPassword;
    }

    this.http.put<UserProfile>(`http://localhost:8082/api/users/${userId}`, body).subscribe({
      next: updated => {
        this.profile = updated;
        this.authService.patchCurrentUser({ fullName: updated.fullName });
        this.toast.success('Profil mis à jour avec succès !');
        this.showEditForm = false;
        this.currentPassword = '';
        this.newPassword = '';
        this.confirmPassword = '';
        this.saving = false;
      },
      error: err => {
        this.error = err.error?.error || 'Erreur lors de la mise à jour';
        this.saving = false;
      }
    });
  }

  getAvatarClass(name: string): string {
    return 'av-' + (name || 'U').charAt(0).toLowerCase();
  }

  getRoleLabel(role: string): string {
    const map: Record<string, string> = {
      STUDENT: 'Étudiant', ALUMNI: 'Alumni', RECRUITER: 'Recruteur', ADMIN: 'Administrateur'
    };
    return map[role] || role;
  }

  getRoleIcon(role: string): string {
    const map: Record<string, string> = {
      STUDENT: 'bi-mortarboard-fill', ALUMNI: 'bi-award-fill',
      RECRUITER: 'bi-briefcase-fill', ADMIN: 'bi-shield-fill'
    };
    return map[role] || 'bi-person-fill';
  }
}

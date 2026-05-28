import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';

interface AdminUser {
  id: number;
  email: string;
  fullName: string;
  role: string;
  createdAt: string;
  postCount: number;
  commentCount: number;
}

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
  <div class="container-fluid" style="max-width:1200px;padding:24px">
    <div class="d-flex align-items-center justify-content-between mb-3">
      <div>
        <h2 class="mb-1" style="font-weight:800">Gestion des utilisateurs</h2>
        <div class="text-muted" style="font-size:0.88rem">{{ total }} utilisateur(s) au total</div>
      </div>
      <div class="d-flex gap-2">
        <a routerLink="/admin/stats" class="btn btn-outline-primary btn-sm">
          <i class="bi bi-bar-chart-fill me-1"></i> Statistiques
        </a>
        <a routerLink="/admin/reports" class="btn btn-outline-primary btn-sm">
          <i class="bi bi-shield-fill me-1"></i> Modération
        </a>
      </div>
    </div>

    <!-- Filtres -->
    <div class="ec-card p-3 mb-3 d-flex gap-2 flex-wrap align-items-center">
      <div class="flex-grow-1" style="min-width:240px">
        <input class="form-control" placeholder="🔎 Rechercher par nom ou email..."
               [(ngModel)]="search" (keyup.enter)="load()">
      </div>
      <select class="form-select" style="max-width:200px" [(ngModel)]="role" (change)="load()">
        <option value="">Tous les rôles</option>
        <option value="ADMIN">ADMIN</option>
        <option value="STUDENT">STUDENT</option>
        <option value="ALUMNI">ALUMNI</option>
        <option value="RECRUITER">RECRUITER</option>
        <option value="TEACHER_STAFF">TEACHER_STAFF</option>
      </select>
      <button class="btn btn-primary" (click)="load()">
        <i class="bi bi-search me-1"></i> Filtrer
      </button>
    </div>

    <!-- Liste -->
    <div class="ec-card" style="overflow-x:auto">
      <table class="table table-hover mb-0" style="font-size:0.9rem">
        <thead style="background:var(--bg-2);position:sticky;top:0">
          <tr>
            <th>#</th>
            <th>Utilisateur</th>
            <th>Email</th>
            <th>Rôle</th>
            <th class="text-center">Posts</th>
            <th class="text-center">Commentaires</th>
            <th>Inscrit le</th>
            <th class="text-end">Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr *ngFor="let u of users">
            <td class="text-muted">{{ u.id }}</td>
            <td>
              <div class="d-flex align-items-center gap-2">
                <div class="ec-avatar ec-avatar-sm" [ngClass]="avatarCls(u.fullName)">
                  {{ (u.fullName || u.email).charAt(0) | uppercase }}
                </div>
                <span class="fw-semibold">{{ u.fullName }}</span>
              </div>
            </td>
            <td class="text-muted">{{ u.email }}</td>
            <td>
              <select class="form-select form-select-sm" style="min-width:140px"
                      [ngModel]="u.role" (ngModelChange)="changeRole(u, $event)">
                <option value="STUDENT">STUDENT</option>
                <option value="ALUMNI">ALUMNI</option>
                <option value="RECRUITER">RECRUITER</option>
                <option value="TEACHER_STAFF">TEACHER_STAFF</option>
                <option value="ADMIN">ADMIN</option>
              </select>
            </td>
            <td class="text-center"><span class="badge bg-primary">{{ u.postCount }}</span></td>
            <td class="text-center"><span class="badge bg-secondary">{{ u.commentCount }}</span></td>
            <td class="text-muted" style="font-size:0.82rem">{{ formatDate(u.createdAt) }}</td>
            <td class="text-end">
              <button class="btn btn-sm btn-outline-danger" (click)="remove(u)" title="Supprimer">
                <i class="bi bi-trash"></i>
              </button>
            </td>
          </tr>
          <tr *ngIf="!loading && users.length === 0">
            <td colspan="8" class="text-center text-muted py-4">Aucun utilisateur trouvé</td>
          </tr>
          <tr *ngIf="loading">
            <td colspan="8" class="text-center py-4">
              <div class="spinner-border spinner-border-sm" role="status"></div>
              <span class="ms-2">Chargement...</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Pagination -->
    <div class="d-flex justify-content-between align-items-center mt-3" *ngIf="totalPages > 1">
      <div class="text-muted" style="font-size:0.85rem">Page {{ page + 1 }} / {{ totalPages }}</div>
      <div class="d-flex gap-2">
        <button class="btn btn-sm btn-outline-secondary" [disabled]="page === 0" (click)="page = page - 1; load()">
          ← Précédent
        </button>
        <button class="btn btn-sm btn-outline-secondary" [disabled]="page >= totalPages - 1" (click)="page = page + 1; load()">
          Suivant →
        </button>
      </div>
    </div>

    <div *ngIf="error" class="alert alert-danger mt-3">{{ error }}</div>
  </div>
  `,
  styles: [`
    table th { font-weight: 700; font-size: 0.78rem; text-transform: uppercase; letter-spacing: 0.04em; color: var(--muted); }
    table td { vertical-align: middle; }
  `]
})
export class AdminUsersComponent implements OnInit {
  private http = inject(HttpClient);

  users: AdminUser[] = [];
  total = 0;
  totalPages = 0;
  page = 0;
  size = 20;
  search = '';
  role = '';
  loading = false;
  error: string | null = null;

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading = true;
    this.error = null;
    const params: any = { page: this.page, size: this.size };
    if (this.search.trim()) params.q = this.search.trim();
    if (this.role) params.role = this.role;
    this.http.get<any>('http://localhost:8082/api/admin/users', { params }).subscribe({
      next: (res) => {
        this.users = res.content || [];
        this.total = res.totalElements || 0;
        this.totalPages = res.totalPages || 0;
        this.loading = false;
      },
      error: (e) => {
        this.error = 'Erreur de chargement: ' + (e?.error?.message || e.message);
        this.loading = false;
      }
    });
  }

  changeRole(u: AdminUser, newRole: string): void {
    if (newRole === u.role) return;
    if (!confirm(`Changer le rôle de ${u.fullName} de ${u.role} vers ${newRole} ?`)) {
      return;
    }
    this.http.patch<AdminUser>(
      `http://localhost:8082/api/admin/users/${u.id}/role`,
      { role: newRole }
    ).subscribe({
      next: (res) => { u.role = res.role; },
      error: (e) => { alert('Erreur: ' + (e?.error?.message || e.message)); this.load(); }
    });
  }

  remove(u: AdminUser): void {
    if (!confirm(`⚠️ Supprimer DEFINITIVEMENT ${u.fullName} (${u.email}) ?\n\nCela supprimera aussi ses ${u.postCount} posts et ${u.commentCount} commentaires.`)) {
      return;
    }
    this.http.delete(`http://localhost:8082/api/admin/users/${u.id}`).subscribe({
      next: () => { this.load(); },
      error: (e) => { alert('Erreur: ' + (e?.error?.message || e.message)); }
    });
  }

  formatDate(s?: string): string {
    if (!s) return '';
    try { return new Date(s).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }); }
    catch { return s; }
  }

  avatarCls(name?: string): string {
    if (!name) return 'av-a';
    const c = name.charAt(0).toLowerCase();
    return 'av-' + (c >= 'a' && c <= 'z' ? c : 'a');
  }
}

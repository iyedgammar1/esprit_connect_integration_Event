import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Post } from '../../core/models/post.model';
import { PostService } from '../../core/services/post.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-my-posts',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule],
  styles: [`
    .my-post-card { background:#fff; border-radius:12px; border:1px solid #e2e8f0; padding:18px;
      box-shadow:0 1px 3px rgba(0,0,0,0.06); transition:box-shadow 0.15s; }
    .my-post-card:hover { box-shadow:0 4px 16px rgba(0,0,0,0.1); }
    .type-badge { display:inline-flex; align-items:center; gap:4px; font-size:0.7rem; font-weight:700;
      letter-spacing:0.06em; text-transform:uppercase; padding:2px 8px; border-radius:5px; }
    .type-TEXT { background:#FFF5F5; color:#ED1C24; }
    .type-IMAGE { background:#f0fdf4; color:#16a34a; }
    .type-ARTICLE { background:#fdf4ff; color:#9333ea; }
    .type-JOB_SHARE { background:#fff7ed; color:#ea580c; }
    .stat-pill { display:inline-flex; align-items:center; gap:4px; font-size:0.8rem; color:#64748b; }
    .edit-overlay { background:#f8fafc; border-radius:10px; padding:14px; border:1px solid #e2e8f0; margin-top:10px; }
  `],
  template: `
    <div class="container" style="max-width:760px;padding-top:2rem;padding-bottom:3rem">

      <!-- Header -->
      <div class="d-flex align-items-center justify-content-between mb-4">
        <div>
          <h4 class="fw-bold mb-0" style="color:#1e293b">Mes publications</h4>
          <p class="text-muted small mb-0">{{ posts.length }} publication(s)</p>
        </div>
        <a routerLink="/feed" class="btn btn-light btn-sm rounded-pill">
          <i class="bi bi-arrow-left me-1"></i> Fil d'actualité
        </a>
      </div>

      <!-- Loading -->
      <div *ngIf="loading" class="text-center py-5">
        <div class="spinner-border text-primary"></div>
      </div>

      <!-- Empty state -->
      <div *ngIf="!loading && posts.length === 0" class="text-center py-5">
        <i class="bi bi-journal-text text-muted" style="font-size:3rem;opacity:0.35"></i>
        <p class="fw-semibold mt-3 mb-1" style="color:#1e293b">Aucune publication</p>
        <p class="text-muted small mb-3">Vous n'avez pas encore publié.</p>
        <a routerLink="/feed" class="btn btn-primary rounded-pill px-4">Créer une publication</a>
      </div>

      <!-- Posts list -->
      <div *ngFor="let post of posts" class="my-post-card mb-3">

        <!-- Top row -->
        <div class="d-flex align-items-start justify-content-between">
          <div class="d-flex align-items-center gap-2 flex-wrap">
            <span class="type-badge type-{{post.type}}">
              <i class="bi" [ngClass]="typeIcon(post.type)"></i> {{ typeLabel(post.type) }}
            </span>
            <span class="text-muted" style="font-size:0.78rem">{{ post.createdAt | date:'d MMM y, HH:mm' }}</span>
          </div>
          <div class="d-flex gap-1">
            <button class="btn btn-sm btn-light rounded-pill" (click)="startEdit(post)">
              <i class="bi bi-pencil me-1"></i>Modifier
            </button>
            <button class="btn btn-sm btn-outline-danger rounded-pill" (click)="deletePost(post)">
              <i class="bi bi-trash"></i>
            </button>
          </div>
        </div>

        <!-- Content preview -->
        <div *ngIf="editingId !== post.id"
             class="mt-2" style="font-size:0.9rem;color:#334155;white-space:pre-wrap;
                   display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden">
          {{ post.content }}
        </div>

        <!-- Tags -->
        <div *ngIf="(post.tags?.length ?? 0) > 0 && editingId !== post.id" class="d-flex flex-wrap gap-1 mt-2">
          <span *ngFor="let t of post.tags" class="ec-tag">#{{ t }}</span>
        </div>

        <!-- Stats row -->
        <div *ngIf="editingId !== post.id"
             class="d-flex align-items-center gap-3 mt-3 pt-2 border-top">
          <span class="stat-pill"><i class="bi bi-heart me-1"></i>{{ post.reactionCount }}</span>
          <span class="stat-pill"><i class="bi bi-chat-dots me-1"></i>{{ post.commentCount }}</span>
          <a [routerLink]="['/posts', post.id]" class="btn btn-link btn-sm p-0 ms-auto text-decoration-none"
             style="font-size:0.82rem">
            Voir le détail <i class="bi bi-arrow-right ms-1"></i>
          </a>
        </div>

        <!-- Edit form -->
        <div *ngIf="editingId === post.id" class="edit-overlay">
          <form [formGroup]="editForm" (ngSubmit)="saveEdit(post)">
            <!-- Type selector -->
            <div class="d-flex flex-wrap gap-2 mb-2">
              <button type="button" class="btn btn-sm" [ngClass]="editForm.value.type==='TEXT' ? 'btn-primary' : 'btn-outline-secondary'"
                      (click)="editForm.patchValue({type:'TEXT'})">Texte</button>
              <button type="button" class="btn btn-sm" [ngClass]="editForm.value.type==='IMAGE' ? 'btn-primary' : 'btn-outline-secondary'"
                      (click)="editForm.patchValue({type:'IMAGE'})">Image</button>
              <button type="button" class="btn btn-sm" [ngClass]="editForm.value.type==='ARTICLE' ? 'btn-primary' : 'btn-outline-secondary'"
                      (click)="editForm.patchValue({type:'ARTICLE'})">Article</button>
              <button type="button" class="btn btn-sm" [ngClass]="editForm.value.type==='JOB_SHARE' ? 'btn-primary' : 'btn-outline-secondary'"
                      (click)="editForm.patchValue({type:'JOB_SHARE'})">Emploi</button>
            </div>
            <textarea class="form-control mb-2" rows="4" formControlName="content"
                      style="border-radius:10px;font-size:0.9rem;resize:none"></textarea>
            <input type="url" class="form-control form-control-sm mb-2" formControlName="mediaUrl"
                   placeholder="URL média (optionnel)" style="border-radius:8px" />
            <div class="d-flex gap-2 justify-content-end">
              <button type="button" class="btn btn-light btn-sm rounded-pill" (click)="cancelEdit()">Annuler</button>
              <button type="submit" class="btn btn-primary btn-sm rounded-pill" [disabled]="editForm.invalid || saving">
                <span *ngIf="saving" class="spinner-border spinner-border-sm me-1" style="width:12px;height:12px"></span>
                Enregistrer
              </button>
            </div>
          </form>
        </div>

      </div>

      <!-- Pagination -->
      <div *ngIf="totalPages > 1" class="d-flex justify-content-center gap-3 py-3">
        <button class="btn btn-outline-primary btn-sm rounded-pill" [disabled]="page===0" (click)="prevPage()">
          <i class="bi bi-chevron-left me-1"></i>Précédent
        </button>
        <span class="text-muted small">Page {{ page+1 }} / {{ totalPages }}</span>
        <button class="btn btn-outline-primary btn-sm rounded-pill" [disabled]="page>=totalPages-1" (click)="nextPage()">
          Suivant<i class="bi bi-chevron-right ms-1"></i>
        </button>
      </div>

    </div>
  `
})
export class MyPostsComponent implements OnInit {
  posts: Post[] = [];
  loading = true;
  page = 0;
  totalPages = 1;
  editingId: number | null = null;
  saving = false;
  editForm: FormGroup;

  constructor(
    private fb: FormBuilder,
    private postService: PostService,
    public authService: AuthService
  ) {
    this.editForm = this.fb.group({
      content: ['', [Validators.required, Validators.minLength(1), Validators.maxLength(3000)]],
      mediaUrl: ['', Validators.maxLength(500)],
      type: ['TEXT']
    });
  }

  ngOnInit(): void { this.load(); }

  load(): void {
    const userId = this.authService.getCurrentUser()?.userId;
    if (!userId) return;
    this.loading = true;
    this.postService.getPostsByUser(userId, this.page, 10).subscribe({
      next: page => {
        this.posts = page.content;
        this.totalPages = page.totalPages;
        this.loading = false;
      },
      error: () => { this.loading = false; }
    });
  }

  prevPage(): void { if (this.page > 0) { this.page--; this.load(); } }
  nextPage(): void { if (this.page < this.totalPages - 1) { this.page++; this.load(); } }

  startEdit(post: Post): void {
    this.editingId = post.id;
    this.editForm.patchValue({ content: post.content, mediaUrl: post.mediaUrl || '', type: post.type || 'TEXT' });
  }

  cancelEdit(): void { this.editingId = null; }

  saveEdit(post: Post): void {
    if (this.editForm.invalid) return;
    this.saving = true;
    this.postService.updatePost(post.id, {
      content: this.editForm.value.content,
      mediaUrl: this.editForm.value.mediaUrl || undefined,
      type: this.editForm.value.type
    }).subscribe({
      next: updated => {
        const idx = this.posts.findIndex(p => p.id === post.id);
        if (idx !== -1) this.posts[idx] = updated;
        this.editingId = null;
        this.saving = false;
      },
      error: () => { this.saving = false; }
    });
  }

  deletePost(post: Post): void {
    if (!confirm('Supprimer cette publication ?')) return;
    this.postService.deletePost(post.id).subscribe({
      next: () => { this.posts = this.posts.filter(p => p.id !== post.id); }
    });
  }

  typeIcon(type: string): string {
    const map: Record<string, string> = { IMAGE: 'bi-image', ARTICLE: 'bi-newspaper', JOB_SHARE: 'bi-briefcase', TEXT: 'bi-fonts' };
    return map[type] || 'bi-fonts';
  }

  typeLabel(type: string): string {
    const map: Record<string, string> = { IMAGE: 'Image', ARTICLE: 'Article', JOB_SHARE: 'Emploi', TEXT: 'Texte' };
    return map[type] || 'Texte';
  }
}

import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Post } from '../../core/models/post.model';
import { Comment } from '../../core/models/comment.model';
import { PostService } from '../../core/services/post.service';
import { CommentService } from '../../core/services/comment.service';
import { AuthService } from '../../core/services/auth.service';
import { ReportService } from '../../core/services/report.service';

@Component({
  selector: 'app-post-detail',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule],
  styles: [`
    .detail-card { background:#fff; border-radius:14px; border:1px solid #e2e8f0; box-shadow:0 2px 8px rgba(0,0,0,0.07); }
    .type-badge { display:inline-flex; align-items:center; gap:4px; font-size:0.72rem; font-weight:700;
      letter-spacing:0.06em; text-transform:uppercase; padding:3px 10px; border-radius:6px; }
    .type-TEXT { background:#FFF5F5; color:#ED1C24; }
    .type-IMAGE { background:#f0fdf4; color:#16a34a; }
    .type-ARTICLE { background:#fdf4ff; color:#9333ea; }
    .type-JOB_SHARE { background:#fff7ed; color:#ea580c; }
    .reaction-pill {
      display:inline-flex; align-items:center; gap:4px; padding:6px 14px;
      border-radius:20px; border:1.5px solid #e2e8f0; background:#f8fafc;
      font-size:0.85rem; font-weight:500; color:#64748b; cursor:pointer;
      transition:all 0.15s;
    }
    .reaction-pill:hover { border-color:#ED1C24; background:#FFF5F5; color:#ED1C24; }
    .reaction-pill.active { border-color:#ED1C24; background:#FFF5F5; color:#ED1C24; font-weight:700; }
    .comment-bubble { background:#f8fafc; border-radius:12px; padding:10px 14px; }
    .reply-bubble { background:#f1f5f9; border-radius:10px; padding:8px 12px; }
    .action-row button { background:none; border:none; color:#94a3b8; font-size:0.8rem; cursor:pointer; padding:2px 6px; border-radius:6px; }
    .action-row button:hover { color:#ED1C24; background:#FFF5F5; }
    .media-img { width:100%; max-height:420px; object-fit:cover; border-radius:10px; margin-top:12px; }
  `],
  template: `
    <div class="container" style="max-width:720px;padding-top:2rem;padding-bottom:3rem">

      <!-- Back -->
      <a routerLink="/feed" class="btn btn-light btn-sm rounded-pill mb-3">
        <i class="bi bi-arrow-left me-1"></i> Retour au fil
      </a>

      <!-- Loading -->
      <div *ngIf="loading" class="text-center py-5">
        <div class="spinner-border text-primary"></div>
      </div>

      <!-- Post card -->
      <div *ngIf="post" class="detail-card p-4 mb-3">

        <!-- Header -->
        <div class="d-flex align-items-start gap-3 mb-3">
          <div class="ec-avatar ec-avatar-lg flex-shrink-0" [ngClass]="avatarClass(post.authorName)">
            {{ post.authorName.charAt(0) | uppercase }}
          </div>
          <div class="flex-grow-1">
            <div class="fw-semibold" style="color:#1e293b">{{ post.authorName }}</div>
            <div class="d-flex align-items-center gap-2 mt-1">
              <span class="text-muted" style="font-size:0.78rem">{{ post.createdAt | date:'d MMM y, HH:mm' }}</span>
              <span class="type-badge type-{{post.type}}">
                <i class="bi" [ngClass]="typeIcon(post.type)"></i>
                {{ typeLabel(post.type) }}
              </span>
            </div>
          </div>
          <!-- Owner actions -->
          <div *ngIf="isOwner(post)" class="dropdown">
            <button class="btn btn-sm btn-light rounded-circle" data-bs-toggle="dropdown">
              <i class="bi bi-three-dots"></i>
            </button>
            <ul class="dropdown-menu dropdown-menu-end">
              <li><button class="dropdown-item" (click)="startEdit()"><i class="bi bi-pencil me-2"></i>Modifier</button></li>
              <li><button class="dropdown-item text-danger" (click)="deletePost()"><i class="bi bi-trash me-2"></i>Supprimer</button></li>
            </ul>
          </div>
        </div>

        <!-- Edit inline -->
        <div *ngIf="editing" class="mb-3">
          <form [formGroup]="editForm" (ngSubmit)="saveEdit()">
            <textarea class="form-control mb-2" rows="4" formControlName="content" style="border-radius:10px;font-size:0.9rem"></textarea>
            <input type="url" class="form-control form-control-sm mb-2" formControlName="mediaUrl"
                   placeholder="URL média (optionnel)" style="border-radius:8px">
            <div class="d-flex gap-2">
              <button type="submit" class="btn btn-primary btn-sm rounded-pill" [disabled]="editForm.invalid || saving">
                <span *ngIf="saving" class="spinner-border spinner-border-sm me-1" style="width:12px;height:12px"></span>
                Enregistrer
              </button>
              <button type="button" class="btn btn-light btn-sm rounded-pill" (click)="cancelEdit()">Annuler</button>
            </div>
          </form>
        </div>

        <!-- Content -->
        <div *ngIf="!editing" style="font-size:0.95rem;color:#1e293b;white-space:pre-wrap;line-height:1.65">{{ post.content }}</div>

        <!-- Tags -->
        <div *ngIf="(post.tags?.length ?? 0) > 0" class="d-flex flex-wrap gap-1 mt-2">
          <span *ngFor="let t of post.tags" class="ec-tag">#{{ t }}</span>
        </div>

        <!-- Media -->
        <img *ngIf="post.mediaUrl && isImageUrl(post.mediaUrl)" [src]="post.mediaUrl"
             class="media-img" alt="media" (error)="onImgError($event)" />
        <video *ngIf="post.mediaUrl && !isImageUrl(post.mediaUrl)" [src]="post.mediaUrl"
               controls class="media-img" style="background:#000"></video>

        <!-- Stats row -->
        <div class="d-flex align-items-center gap-3 mt-3 pt-3 border-top" style="font-size:0.85rem;color:#64748b">
          <span *ngFor="let r of topReactions(post)">{{ r[0] }} {{ r[1] }}</span>
          <span class="ms-auto"><i class="bi bi-chat-dots me-1"></i>{{ post.commentCount }} commentaire(s)</span>
        </div>

        <!-- Reaction bar -->
        <div class="d-flex flex-wrap gap-2 mt-3 pt-2 border-top">
          <button *ngFor="let r of reactions" class="reaction-pill"
                  [class.active]="post.currentUserReaction === r.type"
                  (click)="react(r.type)">
            {{ r.emoji }} {{ r.label }}
          </button>
        </div>
      </div>

      <!-- Comments section -->
      <div *ngIf="post" class="detail-card p-4">
        <h6 class="fw-bold mb-3" style="color:#1e293b">
          <i class="bi bi-chat-dots me-2 text-primary"></i>Commentaires ({{ comments.length }})
        </h6>

        <!-- Add comment -->
        <form [formGroup]="commentForm" (ngSubmit)="addComment()" class="mb-4">
          <div class="d-flex gap-2">
            <div class="ec-avatar ec-avatar-sm flex-shrink-0"
                 [ngClass]="avatarClass(authService.getCurrentUser()?.fullName || 'U')">
              {{ (authService.getCurrentUser()?.fullName?.charAt(0) || 'U') | uppercase }}
            </div>
            <div class="flex-grow-1">
              <textarea class="form-control form-control-sm" rows="2" formControlName="content"
                        placeholder="Ajouter un commentaire…"
                        style="border-radius:10px;resize:none;font-size:0.875rem"></textarea>
              <div class="d-flex justify-content-end mt-1">
                <button type="submit" class="btn btn-primary btn-sm rounded-pill px-3"
                        [disabled]="commentForm.invalid || submittingComment">
                  <span *ngIf="submittingComment" class="spinner-border spinner-border-sm me-1" style="width:12px;height:12px"></span>
                  Commenter
                </button>
              </div>
            </div>
          </div>
        </form>

        <!-- Comment list -->
        <div *ngFor="let c of comments" class="mb-3">
          <div class="d-flex gap-2">
            <div class="ec-avatar ec-avatar-sm flex-shrink-0" [ngClass]="avatarClass(c.authorName)">
              {{ c.authorName.charAt(0) | uppercase }}
            </div>
            <div class="flex-grow-1">
              <div class="comment-bubble">
                <div class="d-flex justify-content-between align-items-start">
                  <span class="fw-semibold" style="font-size:0.85rem;color:#1e293b">{{ c.authorName }}</span>
                  <span class="text-muted" style="font-size:0.72rem">{{ c.createdAt | date:'d MMM, HH:mm' }}</span>
                </div>
                <div style="font-size:0.88rem;color:#334155;margin-top:3px">{{ c.content }}</div>
              </div>
              <div class="action-row d-flex gap-1 mt-1 ms-1">
                <button (click)="setReplyTarget(c)"><i class="bi bi-reply me-1"></i>Répondre</button>
                <button *ngIf="isCommentOwner(c)" class="text-danger" (click)="deleteComment(c)">
                  <i class="bi bi-trash"></i>
                </button>
              </div>

              <!-- Reply form -->
              <div *ngIf="replyTarget?.id === c.id" class="mt-2 ms-3">
                <form [formGroup]="replyForm" (ngSubmit)="addReply(c.id)">
                  <div class="d-flex gap-2">
                    <div class="flex-grow-1">
                      <textarea class="form-control form-control-sm" rows="2" formControlName="content"
                                [placeholder]="'Répondre à ' + c.authorName + '…'"
                                style="border-radius:10px;resize:none;font-size:0.85rem"></textarea>
                    </div>
                    <div class="d-flex flex-column gap-1">
                      <button type="submit" class="btn btn-primary btn-sm rounded-pill px-2"
                              [disabled]="replyForm.invalid || submittingReply">Envoyer</button>
                      <button type="button" class="btn btn-light btn-sm rounded-pill px-2"
                              (click)="replyTarget=null">Annuler</button>
                    </div>
                  </div>
                </form>
              </div>

              <!-- Replies -->
              <div *ngFor="let reply of c.replies" class="d-flex gap-2 mt-2 ms-3">
                <div class="ec-avatar ec-avatar-sm flex-shrink-0" style="width:28px;height:28px;font-size:0.7rem"
                     [ngClass]="avatarClass(reply.authorName)">
                  {{ reply.authorName.charAt(0) | uppercase }}
                </div>
                <div class="flex-grow-1">
                  <div class="reply-bubble">
                    <div class="d-flex justify-content-between">
                      <span class="fw-semibold" style="font-size:0.82rem;color:#1e293b">{{ reply.authorName }}</span>
                      <span class="text-muted" style="font-size:0.7rem">{{ reply.createdAt | date:'d MMM, HH:mm' }}</span>
                    </div>
                    <div style="font-size:0.85rem;color:#334155;margin-top:2px">{{ reply.content }}</div>
                  </div>
                  <div class="action-row d-flex gap-1 mt-1 ms-1">
                    <button *ngIf="isCommentOwner(reply)" class="text-danger" (click)="deleteComment(reply)">
                      <i class="bi bi-trash"></i>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div *ngIf="comments.length === 0 && !loadingComments" class="text-center text-muted py-3 small">
          Aucun commentaire pour l'instant. Soyez le premier !
        </div>
      </div>

    </div>
  `
})
export class PostDetailComponent implements OnInit {
  post: Post | null = null;
  comments: Comment[] = [];
  loading = true;
  loadingComments = false;
  editing = false;
  saving = false;
  submittingComment = false;
  submittingReply = false;
  replyTarget: Comment | null = null;

  commentForm: FormGroup;
  replyForm: FormGroup;
  editForm: FormGroup;

  reactions = [
    { type: 'LIKE', emoji: '👍', label: 'J\'aime' },
    { type: 'LOVE', emoji: '❤️', label: 'J\'adore' },
    { type: 'INSIGHTFUL', emoji: '💡', label: 'Instructif' },
    { type: 'CONGRATS', emoji: '🎉', label: 'Félicitations' }
  ];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private fb: FormBuilder,
    private postService: PostService,
    private commentService: CommentService,
    public authService: AuthService,
    private reportService: ReportService
  ) {
    this.commentForm = this.fb.group({ content: ['', [Validators.required, Validators.minLength(1)]] });
    this.replyForm = this.fb.group({ content: ['', [Validators.required, Validators.minLength(1)]] });
    this.editForm = this.fb.group({
      content: ['', [Validators.required, Validators.minLength(1)]],
      mediaUrl: ['']
    });
  }

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.postService.getPost(id).subscribe({
      next: p => { this.post = p; this.loading = false; this.loadComments(id); },
      error: () => { this.loading = false; this.router.navigate(['/feed']); }
    });
  }

  loadComments(postId: number): void {
    this.loadingComments = true;
    this.commentService.getComments(postId, 0, 100).subscribe({
      next: page => { this.comments = page.content; this.loadingComments = false; },
      error: () => { this.loadingComments = false; }
    });
  }

  addComment(): void {
    if (this.commentForm.invalid || !this.post) return;
    this.submittingComment = true;
    this.commentService.addComment(this.post.id, { content: this.commentForm.value.content }).subscribe({
      next: c => {
        this.comments.unshift(c);
        this.post!.commentCount++;
        this.commentForm.reset();
        this.submittingComment = false;
      },
      error: () => { this.submittingComment = false; }
    });
  }

  setReplyTarget(c: Comment): void {
    this.replyTarget = c;
    this.replyForm.reset();
  }

  addReply(parentId: number): void {
    if (this.replyForm.invalid || !this.post) return;
    this.submittingReply = true;
    this.commentService.addComment(this.post.id, { content: this.replyForm.value.content, parentCommentId: parentId }).subscribe({
      next: reply => {
        const parent = this.comments.find(c => c.id === parentId);
        if (parent) parent.replies = [...(parent.replies || []), reply];
        this.replyTarget = null;
        this.replyForm.reset();
        this.submittingReply = false;
      },
      error: () => { this.submittingReply = false; }
    });
  }

  deleteComment(c: Comment): void {
    if (!this.post || !confirm('Supprimer ce commentaire ?')) return;
    this.commentService.deleteComment(this.post.id, c.id).subscribe({
      next: () => {
        if (c.parentCommentId) {
          const parent = this.comments.find(p => p.id === c.parentCommentId);
          if (parent) parent.replies = parent.replies.filter(r => r.id !== c.id);
        } else {
          this.comments = this.comments.filter(x => x.id !== c.id);
        }
        this.post!.commentCount--;
      }
    });
  }

  react(type: string): void {
    if (!this.post) return;
    this.postService.react(this.post.id, type).subscribe({
      next: () => {
        if (!this.post) return;
        if (this.post.currentUserReaction === type) {
          this.post.currentUserReaction = undefined;
          this.post.reactionSummary[type] = Math.max(0, (this.post.reactionSummary[type] || 1) - 1);
        } else {
          if (this.post.currentUserReaction) {
            const prev = this.post.currentUserReaction;
            this.post.reactionSummary[prev] = Math.max(0, (this.post.reactionSummary[prev] || 1) - 1);
          }
          this.post.currentUserReaction = type;
          this.post.reactionSummary[type] = (this.post.reactionSummary[type] || 0) + 1;
        }
        this.post.reactionCount = Object.values(this.post.reactionSummary).reduce((a, b) => a + b, 0);
      }
    });
  }

  startEdit(): void {
    if (!this.post) return;
    this.editForm.patchValue({ content: this.post.content, mediaUrl: this.post.mediaUrl || '' });
    this.editing = true;
  }

  cancelEdit(): void { this.editing = false; }

  saveEdit(): void {
    if (!this.post || this.editForm.invalid) return;
    this.saving = true;
    this.postService.updatePost(this.post.id, {
      content: this.editForm.value.content,
      mediaUrl: this.editForm.value.mediaUrl || undefined,
      type: this.post.type
    }).subscribe({
      next: p => { this.post = p; this.editing = false; this.saving = false; },
      error: () => { this.saving = false; }
    });
  }

  deletePost(): void {
    if (!this.post || !confirm('Supprimer cette publication ?')) return;
    this.postService.deletePost(this.post.id).subscribe({
      next: () => this.router.navigate(['/feed'])
    });
  }

  isOwner(post: Post): boolean {
    return this.authService.getCurrentUser()?.userId === post.authorId;
  }

  isCommentOwner(c: Comment): boolean {
    return this.authService.getCurrentUser()?.userId === c.authorId;
  }

  topReactions(post: Post): [string, number][] {
    const emojiMap: Record<string, string> = { LIKE: '👍', LOVE: '❤️', INSIGHTFUL: '💡', CONGRATS: '🎉' };
    return Object.entries(post.reactionSummary || {})
      .filter(([, v]) => v > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([k, v]) => [emojiMap[k] || k, v]);
  }

  avatarClass(name: string): string {
    return 'av-' + (name || 'U').charAt(0).toLowerCase();
  }

  typeIcon(type: string): string {
    const map: Record<string, string> = { IMAGE: 'bi-image', ARTICLE: 'bi-newspaper', JOB_SHARE: 'bi-briefcase', TEXT: 'bi-fonts' };
    return map[type] || 'bi-fonts';
  }

  typeLabel(type: string): string {
    const map: Record<string, string> = { IMAGE: 'Image', ARTICLE: 'Article', JOB_SHARE: 'Emploi', TEXT: 'Texte' };
    return map[type] || 'Texte';
  }

  onImgError(event: Event): void {
    (event.target as HTMLElement).style.display = 'none';
  }

  isImageUrl(url: string): boolean {
    return !url.match(/\.(mp4|webm|ogg)(\?.*)?$/i);
  }
}

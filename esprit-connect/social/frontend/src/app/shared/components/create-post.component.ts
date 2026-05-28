import { Component, EventEmitter, Output, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { FormsModule } from '@angular/forms';
import { Post } from '../../core/models/post.model';
import { PostService } from '../../core/services/post.service';
import { AuthService } from '../../core/services/auth.service';
import { UploadService } from '../../core/services/upload.service';
import { PollService } from '../../core/services/poll.service';

@Component({
  selector: 'app-create-post',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  styles: [`
    .create-box { background:var(--card,#fff); border-radius:12px; padding:16px; border:1px solid var(--card-border,#e2e8f0); box-shadow:0 1px 3px rgba(0,0,0,0.06); }
    .fake-input {
      flex:1; background:var(--bg-2,#f1f5f9); border-radius:24px;
      padding:10px 16px; cursor:pointer; color:var(--muted,#94a3b8);
      font-size:0.9rem; border:1.5px solid transparent; transition:all 0.15s;
    }
    .fake-input:hover { border-color:var(--card-border,#cbd5e1); background:var(--bg,#eef2f7); }
    textarea.real-input {
      width:100%; background:var(--bg-2,#f8fafc); border-radius:12px;
      padding:12px 14px; font-size:0.9rem; resize:none;
      border:1.5px solid var(--card-border,#e2e8f0); outline:none; transition:all 0.2s;
      font-family:inherit; color:var(--text,#1e293b); display:block;
    }
    textarea.real-input:focus { border-color:#ED1C24; background:#fff; box-shadow:0 0 0 3px rgba(237,28,36,0.08); }
    .char-count { font-size:0.72rem; color:#94a3b8; text-align:right; }
    .type-btn {
      display:flex; align-items:center; gap:5px; padding:5px 11px;
      border-radius:8px; border:1.5px solid var(--card-border,#e2e8f0); background:var(--bg-2,#f8fafc);
      font-size:0.8rem; font-weight:500; color:var(--muted,#64748b); cursor:pointer; transition:all 0.15s;
    }
    .type-btn.active { border-color:#ED1C24; background:#FFF5F5; color:#ED1C24; }
    .type-btn:hover:not(.active) { border-color:var(--card-border,#cbd5e1); background:var(--bg,#f1f5f9); }
    .action-btn {
      display:flex; align-items:center; gap:6px; padding:6px 12px;
      border-radius:8px; border:none; background:transparent;
      font-size:0.85rem; font-weight:500; color:var(--muted,#64748b); cursor:pointer; transition:background 0.15s;
    }
    .action-btn:hover { background:var(--bg,#f1f5f9); color:#ED1C24; }
    .publish-btn {
      background:#ED1C24; color:#fff; border:none; border-radius:20px;
      padding:7px 20px; font-size:0.875rem; font-weight:600;
      cursor:pointer; transition:background 0.15s, transform 0.1s; font-family:inherit;
    }
    .publish-btn:hover:not(:disabled) { background:#C61017; transform:translateY(-1px); }
    .publish-btn:disabled { opacity:0.55; cursor:not-allowed; }
    .media-preview { position:relative; margin-top:10px; border-radius:10px; overflow:hidden; background:#000; }
    .media-preview img, .media-preview video {
      width:100%; max-height:300px; object-fit:contain; display:block; border-radius:10px;
    }
    .media-remove {
      position:absolute; top:6px; right:6px; background:rgba(0,0,0,0.55); color:#fff;
      border:none; border-radius:50%; width:28px; height:28px; font-size:0.9rem;
      cursor:pointer; display:flex; align-items:center; justify-content:center;
    }
    .upload-progress {
      height:4px; background:var(--bg-2,#e2e8f0); border-radius:2px; margin-top:8px; overflow:hidden;
    }
    .upload-progress-bar {
      height:100%; background:linear-gradient(90deg,#ED1C24,#C61017);
      border-radius:2px; transition:width 0.3s;
    }
    .type-label {
      display:inline-flex; align-items:center; gap:4px; font-size:0.72rem; font-weight:700;
      letter-spacing:0.06em; text-transform:uppercase; padding:2px 8px; border-radius:5px;
    }
    .type-TEXT { background:#FFF5F5; color:#ED1C24; }
    .type-IMAGE { background:#f0fdf4; color:#16a34a; }
    .type-ARTICLE { background:#fdf4ff; color:#9333ea; }
    .type-JOB_SHARE { background:#fff7ed; color:#ea580c; }
  `],
  template: `
    <div class="create-box mb-3"
         [class.drop-zone-active]="isDragging"
         (dragover)="onDragOver($event)"
         (dragleave)="onDragLeave($event)"
         (drop)="onDrop($event)">
      <div *ngIf="isDragging" class="text-center py-2" style="color:#ED1C24;font-size:0.9rem;font-weight:600;pointer-events:none">
        <i class="bi bi-cloud-upload-fill me-2"></i>Déposer l'image ici
      </div>
      <div class="d-flex gap-3 align-items-start" *ngIf="!isDragging">

        <!-- Avatar -->
        <div class="ec-avatar ec-avatar-lg flex-shrink-0"
             [ngClass]="getAvatarClass(authService.getCurrentUser()?.fullName || 'Esprit')">
          {{ (authService.getCurrentUser()?.fullName?.charAt(0) || 'E') | uppercase }}
        </div>

        <div class="flex-grow-1">

          <!-- État compact -->
          <div *ngIf="!expanded" class="fake-input" (click)="expand()">
            Quoi de neuf ? Partagez avec la communauté Esprit…
          </div>

          <!-- État étendu -->
          <form *ngIf="expanded" [formGroup]="form" (ngSubmit)="submit()">

            <!-- Sélecteur de type -->
            <div class="d-flex flex-wrap gap-2 mb-3">
              <button type="button" class="type-btn" [class.active]="form.value.type==='TEXT'" (click)="setType('TEXT')">
                <i class="bi bi-fonts"></i> Texte
              </button>
              <button type="button" class="type-btn" [class.active]="form.value.type==='IMAGE'" (click)="setType('IMAGE')">
                <i class="bi bi-image"></i> Image
              </button>
              <button type="button" class="type-btn" [class.active]="form.value.type==='ARTICLE'" (click)="setType('ARTICLE')">
                <i class="bi bi-newspaper"></i> Article
              </button>
              <button type="button" class="type-btn" [class.active]="form.value.type==='JOB_SHARE'" (click)="setType('JOB_SHARE')">
                <i class="bi bi-briefcase"></i> Emploi
              </button>
            </div>

            <!-- Zone de texte -->
            <textarea #textareaRef class="real-input" rows="4"
                      [placeholder]="getPlaceholder()"
                      formControlName="content"
                      maxlength="3000">
            </textarea>
            <div class="d-flex justify-content-between align-items-center mt-1">
              <span *ngIf="form.get('content')?.invalid && form.get('content')?.touched"
                    class="text-danger small">Le contenu est obligatoire</span>
              <span *ngIf="!(form.get('content')?.invalid && form.get('content')?.touched)"></span>
              <div class="char-count">{{ form.value.content?.length || 0 }} / 3000</div>
            </div>

            <!-- Upload en cours -->
            <div *ngIf="uploading" class="upload-progress">
              <div class="upload-progress-bar" [style.width]="uploadProgress + '%'"></div>
            </div>
            <div *ngIf="uploading" class="text-muted small mt-1">
              <span class="spinner-border spinner-border-sm me-1" style="width:12px;height:12px"></span>
              Upload en cours…
            </div>

            <!-- Aperçu média -->
            <div *ngIf="previewUrl" class="media-preview">
              <img *ngIf="isImage" [src]="previewUrl" alt="aperçu" />
              <video *ngIf="!isImage" [src]="previewUrl" controls></video>
              <button type="button" class="media-remove" (click)="removeMedia()" title="Supprimer">
                <i class="bi bi-x-lg"></i>
              </button>
            </div>

            <!-- Aperçu des hashtags -->
            <div *ngIf="previewTags.length > 0" class="d-flex flex-wrap gap-1 mt-2">
              <span *ngFor="let tag of previewTags" class="ec-tag">#{{ tag }}</span>
            </div>

            <!-- Barre d'actions -->
            <div class="d-flex justify-content-between align-items-center mt-3">

              <!-- Boutons gauche -->
              <div class="d-flex gap-1" style="position:relative">

                <!-- Upload image/vidéo -->
                <button type="button" class="action-btn" (click)="fileInput.click()"
                        [disabled]="uploading" title="Joindre une image ou vidéo">
                  <i class="bi bi-image" style="color:#10b981"></i>
                  <span class="d-none d-sm-inline">Photo</span>
                </button>
                <input #fileInput type="file" accept="image/*,video/*"
                       style="display:none" (change)="onFileSelected($event)" />

                <!-- Emoji picker toggle -->
                <button type="button" class="action-btn"
                        [style.color]="showEmojiPicker ? '#ED1C24' : ''"
                        (click)="showEmojiPicker = !showEmojiPicker" title="Emoji">
                  <i class="bi bi-emoji-smile"></i>
                  <span class="d-none d-sm-inline">Emoji</span>
                </button>

                <!-- Emoji picker panel -->
                <div *ngIf="showEmojiPicker" class="emoji-picker">
                  <div *ngFor="let grp of emojiGroups">
                    <div class="emoji-category">{{ grp.label }}</div>
                    <div class="emoji-grid">
                      <button *ngFor="let e of grp.emojis" type="button"
                              class="emoji-btn" (click)="insertEmoji(e); showEmojiPicker=false">
                        {{ e }}
                      </button>
                    </div>
                  </div>
                </div>

                <!-- URL manuelle -->
                <button type="button" class="action-btn" (click)="showUrlInput = !showUrlInput"
                        [style.color]="showUrlInput ? '#ED1C24' : ''">
                  <i class="bi bi-link-45deg"></i>
                  <span class="d-none d-sm-inline">URL</span>
                </button>
              </div>

              <!-- Boutons droite -->
              <div class="d-flex align-items-center gap-2">
                <button type="button" class="action-btn"
                        (click)="showPoll = !showPoll"
                        [style.color]="showPoll ? '#ED1C24' : ''"
                        title="Ajouter un sondage">
                  <i class="bi bi-bar-chart-fill me-1"></i>Sondage
                </button>
                <button type="button" class="action-btn" (click)="cancel()">Annuler</button>
                <button class="publish-btn" type="submit"
                        [disabled]="form.invalid || submitting || uploading">
                  <span *ngIf="submitting" class="spinner-border spinner-border-sm me-1"
                        style="width:14px;height:14px;border-width:2px"></span>
                  Publier
                </button>
              </div>
            </div>

            <!-- Formulaire sondage -->
            <div *ngIf="showPoll" class="mt-3 p-3 fade-in"
                 style="background:var(--bg-2);border:1px dashed var(--card-border);border-radius:10px">
              <div style="font-size:0.85rem;font-weight:600;color:var(--text);margin-bottom:8px">
                <i class="bi bi-bar-chart-fill me-1" style="color:#ED1C24"></i>Sondage
              </div>
              <input type="text" class="form-control form-control-sm mb-2"
                     style="border-radius:8px;font-size:0.85rem"
                     placeholder="Question du sondage…"
                     [(ngModel)]="pollQuestion" [ngModelOptions]="{standalone: true}"
                     maxlength="300" />
              <div *ngFor="let opt of pollOptions; let i = index; trackBy: trackByIndex" class="d-flex gap-2 mb-1">
                <input type="text" class="form-control form-control-sm"
                       style="border-radius:8px;font-size:0.85rem"
                       [placeholder]="'Option ' + (i+1)"
                       [(ngModel)]="pollOptions[i]" [ngModelOptions]="{standalone: true}"
                       maxlength="200" />
                <button type="button" *ngIf="pollOptions.length > 2" class="btn btn-outline-danger btn-sm"
                        style="border-radius:8px;padding:3px 8px" (click)="removePollOption(i)">
                  <i class="bi bi-x"></i>
                </button>
              </div>
              <button type="button" *ngIf="pollOptions.length < 6" class="btn btn-outline-secondary btn-sm rounded-pill mt-1"
                      style="font-size:0.78rem" (click)="addPollOption()">
                <i class="bi bi-plus me-1"></i>Ajouter une option
              </button>
            </div>

            <!-- Input URL manuelle -->
            <div *ngIf="showUrlInput" class="mt-2">
              <input type="url" class="form-control form-control-sm"
                     style="border-radius:10px;font-size:0.875rem"
                     placeholder="🔗 Coller l'URL d'une image ou vidéo"
                     formControlName="mediaUrl"
                     (change)="onUrlChange()" />
            </div>

            <!-- Erreur -->
            <div *ngIf="error" class="alert alert-danger mt-2 py-2 small rounded-3">
              <i class="bi bi-exclamation-circle me-1"></i>{{ error }}
            </div>

          </form>
        </div>
      </div>
    </div>

  `
})
export class CreatePostComponent {
  @Output() postCreated = new EventEmitter<Post>();
  @ViewChild('fileInput') fileInputRef!: ElementRef<HTMLInputElement>;
  @ViewChild('textareaRef') textareaRef!: ElementRef<HTMLTextAreaElement>;

  expanded = false;
  showUrlInput = false;
  showEmojiPicker = false;
  isDragging = false;
  submitting = false;
  uploading = false;
  uploadProgress = 0;
  error = '';

  previewUrl: string | null = null;
  isImage = true;
  uploadedFileUrl: string | null = null;

  readonly emojiGroups = [
    { label: 'Expressions', emojis: ['😀','😂','😍','🥰','😎','🤔','😅','😊','😢','😮','😤','🤩','😴','🤗','😭','🙄'] },
    { label: 'Gestes', emojis: ['👍','👎','👋','🙏','👏','💪','🤝','✌️','🤜','🤛','👌','🤞'] },
    { label: 'Symboles', emojis: ['❤️','🔥','✨','💯','🎉','💡','🌟','⚡','🚀','🏆','📚','🎓','💼','📸','🎯','💬'] },
  ];

  form: FormGroup;
  showPoll = false;
  pollQuestion = '';
  pollOptions: string[] = ['', ''];

  constructor(
    private fb: FormBuilder,
    private postService: PostService,
    private uploadService: UploadService,
    private pollSvc: PollService,
    public authService: AuthService
  ) {
    this.form = this.fb.group({
      content: ['', [Validators.required, Validators.minLength(1), Validators.maxLength(3000)]],
      mediaUrl: ['', Validators.maxLength(500)],
      type: ['TEXT']
    });
  }

  addPollOption(): void { if (this.pollOptions.length < 6) this.pollOptions.push(''); }
  removePollOption(i: number): void { if (this.pollOptions.length > 2) this.pollOptions.splice(i, 1); }
  trackByIndex(i: number): number { return i; }

  expand(): void {
    this.expanded = true;
    setTimeout(() => {
      const ta = document.querySelector('textarea.real-input') as HTMLElement;
      ta?.focus();
    }, 50);
  }

  cancel(): void {
    this.expanded = false;
    this.showUrlInput = false;
    this.previewUrl = null;
    this.uploadedFileUrl = null;
    this.error = '';
    this.form.reset({ content: '', mediaUrl: '', type: 'TEXT' });
  }

  setType(type: string): void {
    this.form.patchValue({ type });
  }

  insertEmoji(emoji: string): void {
    const ta = this.textareaRef?.nativeElement;
    const current: string = this.form.value.content || '';
    if (ta) {
      const start = ta.selectionStart ?? current.length;
      const end   = ta.selectionEnd   ?? current.length;
      const newVal = current.slice(0, start) + emoji + current.slice(end);
      this.form.patchValue({ content: newVal });
      setTimeout(() => {
        ta.selectionStart = ta.selectionEnd = start + emoji.length;
        ta.focus();
      }, 0);
    } else {
      this.form.patchValue({ content: current + emoji });
    }
  }

  onDragOver(e: DragEvent): void {
    e.preventDefault();
    e.stopPropagation();
    this.isDragging = true;
    if (!this.expanded) this.expand();
  }

  onDragLeave(e: DragEvent): void {
    e.preventDefault();
    this.isDragging = false;
  }

  onDrop(e: DragEvent): void {
    e.preventDefault();
    this.isDragging = false;
    const file = e.dataTransfer?.files[0];
    if (file && (file.type.startsWith('image/') || file.type.startsWith('video/'))) {
      this.handleFile(file);
    }
  }

  private handleFile(file: File): void {
    const reader = new FileReader();
    reader.onload = ev => {
      this.previewUrl = ev.target?.result as string;
      this.isImage = file.type.startsWith('image/');
      if (this.isImage && this.form.value.type === 'TEXT') {
        this.form.patchValue({ type: 'IMAGE' });
      }
    };
    reader.readAsDataURL(file);

    this.uploading = true;
    this.uploadProgress = 0;
    const interval = setInterval(() => {
      if (this.uploadProgress < 85) this.uploadProgress += 15;
    }, 200);

    this.uploadService.upload(file).subscribe({
      next: res => {
        clearInterval(interval);
        this.uploadProgress = 100;
        this.uploadedFileUrl = res.url;
        this.form.patchValue({ mediaUrl: res.url });
        setTimeout(() => { this.uploading = false; this.uploadProgress = 0; }, 400);
      },
      error: err => {
        clearInterval(interval);
        this.uploading = false;
        this.uploadProgress = 0;
        this.previewUrl = null;
        this.error = err.error?.error || 'Erreur lors de l\'upload du fichier';
      }
    });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    input.value = '';
    this.handleFile(file);
  }

  onUrlChange(): void {
    const url = this.form.value.mediaUrl;
    if (url) {
      this.previewUrl = url;
      this.isImage = !url.match(/\.(mp4|webm|ogg)(\?.*)?$/i);
      this.uploadedFileUrl = url;
    } else {
      this.previewUrl = null;
      this.uploadedFileUrl = null;
    }
  }

  removeMedia(): void {
    this.previewUrl = null;
    this.uploadedFileUrl = null;
    this.form.patchValue({ mediaUrl: '' });
    if (this.fileInputRef?.nativeElement) {
      this.fileInputRef.nativeElement.value = '';
    }
  }

  get previewTags(): string[] {
    const content = this.form.value.content || '';
    const matches = content.match(/#(\w+)/g) || [];
    return matches.map((t: string) => t.slice(1).toLowerCase());
  }

  getPlaceholder(): string {
    switch (this.form.value.type) {
      case 'IMAGE': return 'Décrivez votre image…';
      case 'ARTICLE': return 'Rédigez votre article…';
      case 'JOB_SHARE': return 'Partagez une offre d\'emploi…';
      default: return 'Quoi de neuf ? Partagez avec la communauté Esprit…';
    }
  }

  getAvatarClass(name: string): string {
    return 'av-' + (name || 'U').charAt(0).toLowerCase();
  }

  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.submitting = true;
    this.error = '';
    const { content, type } = this.form.value;
    const mediaUrl = this.uploadedFileUrl || this.form.value.mediaUrl || undefined;

    this.postService.createPost({ content, mediaUrl, type: type || 'TEXT' }).subscribe({
      next: post => {
        // Si un sondage est configuré, le créer
        if (this.showPoll && this.pollQuestion.trim() && this.pollOptions.filter(o => o.trim()).length >= 2) {
          const validOptions = this.pollOptions.filter(o => o.trim());
          this.pollSvc.createPoll(post.id, {
            question: this.pollQuestion,
            options: validOptions
          }).subscribe({
            next: poll => {
              post.poll = poll as any;
              this.postCreated.emit(post);
              this.cancel();
              this.submitting = false;
            },
            error: () => {
              this.postCreated.emit(post);
              this.cancel();
              this.submitting = false;
            }
          });
        } else {
          this.postCreated.emit(post);
          this.cancel();
          this.submitting = false;
        }
      },
      error: err => {
        this.error = err.error?.error || 'Erreur lors de la publication';
        this.submitting = false;
      }
    });
  }
}

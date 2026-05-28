import { Component, EventEmitter, Output, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StoryService } from '../../core/services/story.service';
import { UploadService, UploadResponse } from '../../core/services/upload.service';
import { ToastService } from '../../core/services/toast.service';
import { Story } from '../../core/models/story.model';

const GRADIENTS = [
  'linear-gradient(135deg,#ED1C24,#C61017)',
  'linear-gradient(135deg,#7c3aed,#4f46e5)',
  'linear-gradient(135deg,#0ea5e9,#0284c7)',
  'linear-gradient(135deg,#10b981,#059669)',
  'linear-gradient(135deg,#f59e0b,#d97706)',
  'linear-gradient(135deg,#ec4899,#db2777)',
  'linear-gradient(135deg,#1e293b,#334155)',
  'linear-gradient(135deg,#f97316,#ea580c)',
];

@Component({
  selector: 'app-story-creator',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
<div class="story-creator-overlay" (click)="onOverlayClick($event)">
  <div class="story-creator-modal" (click)="$event.stopPropagation()">

    <!-- Header -->
    <div class="d-flex align-items-center justify-content-between p-3 border-bottom">
      <h6 class="fw-bold mb-0" style="color:#1e293b;font-size:1rem">Créer une story</h6>
      <button class="btn-close" (click)="close()"></button>
    </div>

    <!-- Preview -->
    <div class="story-preview"
         [style.background]="selectedImage ? 'none' : selectedGradient"
         [style.background-image]="selectedImage ? 'url(' + selectedImage + ')' : ''">
      <div *ngIf="selectedImage" class="story-preview-img-overlay"></div>
      <span *ngIf="!selectedImage && !storyText"
            style="opacity:0.5;font-size:0.9rem;color:white;position:absolute">
        Aperçu de votre story...
      </span>
      <p *ngIf="storyText" class="story-preview-text">{{ storyText }}</p>
    </div>

    <!-- Controls -->
    <div class="p-3">

      <!-- Gradient picker -->
      <div *ngIf="!selectedImage" class="d-flex gap-2 flex-wrap mb-3">
        <button *ngFor="let g of gradients; let i = index"
                class="gradient-swatch"
                [style.background]="g"
                [class.active]="selectedGradient === g"
                (click)="selectedGradient = g">
        </button>
      </div>

      <!-- Text input -->
      <div *ngIf="!selectedImage" class="mb-3">
        <textarea class="form-control" rows="3" [(ngModel)]="storyText"
                  placeholder="Écrivez quelque chose…"
                  maxlength="300"
                  style="border-radius:10px;resize:none;font-size:0.9rem"></textarea>
        <div style="font-size:0.72rem;color:#94a3b8;text-align:right;margin-top:2px">
          {{ storyText.length }}/300
        </div>
      </div>

      <!-- OR divider -->
      <div class="d-flex align-items-center gap-2 mb-3">
        <hr class="flex-grow-1 m-0" style="border-color:#e2e8f0">
        <span style="font-size:0.72rem;color:#94a3b8;font-weight:600;text-transform:uppercase">ou</span>
        <hr class="flex-grow-1 m-0" style="border-color:#e2e8f0">
      </div>

      <!-- Image upload -->
      <div class="story-upload-zone" [class.has-image]="!!selectedImage"
           (click)="fileInput.click()"
           (dragover)="$event.preventDefault()"
           (drop)="onDrop($event)">
        <input #fileInput type="file" accept="image/*,video/*" class="d-none"
               (change)="onFileChange($event)">
        <div *ngIf="!selectedImage" class="text-center">
          <i class="bi bi-image" style="font-size:1.6rem;color:#94a3b8"></i>
          <p class="mb-0 mt-1" style="font-size:0.78rem;color:#94a3b8">
            Glissez une image ou cliquez pour choisir
          </p>
        </div>
        <div *ngIf="selectedImage" class="d-flex align-items-center justify-content-between">
          <span style="font-size:0.82rem;color:#10b981;font-weight:600">
            <i class="bi bi-check-circle-fill me-1"></i>Image sélectionnée
          </span>
          <button class="btn btn-sm btn-link text-danger p-0"
                  (click)="removeImage($event)">
            <i class="bi bi-x-circle"></i> Supprimer
          </button>
        </div>
      </div>
    </div>

    <!-- Footer -->
    <div class="d-flex gap-2 justify-content-end p-3 border-top">
      <button class="btn btn-light rounded-pill px-4" (click)="close()">Annuler</button>
      <button class="btn btn-primary rounded-pill px-4"
              [disabled]="!canSubmit || submitting"
              (click)="submit()">
        <span *ngIf="submitting" class="spinner-border spinner-border-sm me-1"
              style="width:14px;height:14px;border-width:2px"></span>
        <i *ngIf="!submitting" class="bi bi-plus-circle me-1"></i>
        Publier
      </button>
    </div>

  </div>
</div>

<style>
.story-creator-overlay {
  position: fixed; inset: 0; background: rgba(15,23,42,0.7);
  display: flex; align-items: center; justify-content: center;
  z-index: 1100; animation: fadeIn 0.15s ease;
}
@keyframes fadeIn { from { opacity:0 } to { opacity:1 } }
.story-creator-modal {
  background: white; border-radius: 18px; width: 100%; max-width: 420px;
  box-shadow: 0 20px 60px rgba(0,0,0,0.25); overflow: hidden;
  animation: slideUp 0.2s ease;
}
@keyframes slideUp { from { transform:translateY(20px);opacity:0 } to { transform:translateY(0);opacity:1 } }
.story-preview {
  width: 100%; height: 220px; display: flex; align-items: center; justify-content: center;
  position: relative; background-size: cover; background-position: center;
  transition: background 0.25s;
}
.story-preview-img-overlay {
  position: absolute; inset: 0; background: rgba(0,0,0,0.3);
}
.story-preview-text {
  position: relative; z-index: 2; color: white; font-size: 1.1rem; font-weight: 700;
  text-align: center; padding: 0 20px; text-shadow: 0 2px 8px rgba(0,0,0,0.4);
  margin: 0; line-height: 1.5;
}
.gradient-swatch {
  width: 32px; height: 32px; border-radius: 50%; border: 3px solid transparent;
  cursor: pointer; transition: transform 0.15s;
  flex-shrink: 0;
}
.gradient-swatch.active { border-color: #ED1C24; transform: scale(1.2); }
.gradient-swatch:not(.active):hover { transform: scale(1.1); }
.story-upload-zone {
  border: 2px dashed #e2e8f0; border-radius: 10px; padding: 14px;
  cursor: pointer; transition: border-color 0.15s, background 0.15s;
}
.story-upload-zone:hover { border-color: #ED1C24; background: #FFF5F5; }
.story-upload-zone.has-image { border-color: #10b981; background: #f0fdf4; }
</style>
  `
})
export class StoryCreatorComponent {
  @Output() created = new EventEmitter<Story>();
  @Output() closed = new EventEmitter<void>();
  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

  readonly gradients = GRADIENTS;
  selectedGradient = GRADIENTS[0];
  storyText = '';
  selectedImage: string | null = null;
  uploadedMediaUrl: string | null = null;
  submitting = false;

  constructor(
    private storyService: StoryService,
    private uploadService: UploadService,
    private toastSvc: ToastService
  ) {}

  get canSubmit(): boolean {
    return !!(this.storyText.trim() || this.uploadedMediaUrl);
  }

  close(): void { this.closed.emit(); }

  onOverlayClick(e: MouseEvent): void { this.close(); }

  onFileChange(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (file) this.handleFile(file);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    const file = event.dataTransfer?.files?.[0];
    if (file) this.handleFile(file);
  }

  handleFile(file: File): void {
    const reader = new FileReader();
    reader.onload = e => { this.selectedImage = e.target?.result as string; };
    reader.readAsDataURL(file);

    this.uploadService.upload(file).subscribe({
      next: (res: UploadResponse) => { this.uploadedMediaUrl = res.url; },
      error: () => this.toastSvc.error('Erreur lors du téléchargement de l\'image')
    });
  }

  removeImage(e: Event): void {
    e.stopPropagation();
    this.selectedImage = null;
    this.uploadedMediaUrl = null;
    if (this.fileInput) this.fileInput.nativeElement.value = '';
  }

  submit(): void {
    if (!this.canSubmit) return;
    this.submitting = true;
    this.storyService.createStory({
      content: this.storyText.trim() || undefined,
      mediaUrl: this.uploadedMediaUrl || undefined,
      backgroundColor: this.uploadedMediaUrl ? undefined : this.selectedGradient
    }).subscribe({
      next: story => {
        this.submitting = false;
        this.toastSvc.success('Story publiée !');
        this.created.emit(story);
        this.close();
      },
      error: () => {
        this.submitting = false;
        this.toastSvc.error('Erreur lors de la publication');
      }
    });
  }
}

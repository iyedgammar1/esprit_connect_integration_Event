import { Component, OnInit, AfterViewInit, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute, RouterModule } from '@angular/router';
import { EvenementService } from '../../services/evenement.service';
import { ModuleNavigationService } from '../../services/module-navigation.service';
import { Evenement } from '../../models/evenement.model';
import { EventsSidebarComponent } from '../events-sidebar/events-sidebar.component';

@Component({
  selector: 'app-post-event',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, EventsSidebarComponent],
  templateUrl: './post-event.component.html',
  styleUrls: ['./post-event.component.css']
})
export class PostEventComponent implements OnInit, AfterViewInit {

  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;
  @ViewChild('canvas') canvasRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('descEditor') descEditor!: ElementRef<HTMLDivElement>;

  private pendingDescription = '';
  private viewInited = false;

  isEditMode = false;
  editId: number | null = null;
  loading = false;
  aiLoading: 'generate' | 'improve' | 'tags' | 'image' | null = null;
  successMsg = '';
  errorMsg = '';
  aiTags: string[] = [];
  aiImageProvider = '';
  posterMode = true;

  // Image handling
  showImageModal = false;
  rawImageSrc = '';
  previewSrc = '';
  cropX = 0;
  cropY = 0;
  imgNaturalW = 0;
  imgNaturalH = 0;

  form: Evenement = {
    name: '',
    location: '',
    linkUrl: '',
    eventExternalId: '',
    imageUrl: '',
    startDate: '',
    endDate: '',
    description: '',
    registrationOption: 'INTERNAL_RSVP',
    maxParticipants: null,
    inviteAudience: false
  };

  isUnlimited = true;

  constructor(
    private evenementService: EvenementService,
    private router: Router,
    private route: ActivatedRoute,
    public nav: ModuleNavigationService
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.isEditMode = true;
      this.editId = +id;
      this.evenementService.getEvenementById(this.editId).subscribe({
        next: (ev) => {
          this.form = {
            ...ev,
            startDate: ev.startDate ? ev.startDate.substring(0, 16) : '',
            endDate: ev.endDate ? ev.endDate.substring(0, 16) : ''
          };
          this.isUnlimited = !ev.maxParticipants;
          if (ev.imageUrl) {
            this.previewSrc = ev.imageUrl;
          }
          const desc = ev.description || '';
          if (this.viewInited) {
            this.descEditor.nativeElement.innerHTML = desc;
          } else {
            this.pendingDescription = desc;
          }
        },
        error: () => this.errorMsg = 'Événement introuvable.'
      });
    }
  }

  ngAfterViewInit(): void {
    this.viewInited = true;
    if (this.pendingDescription) {
      this.descEditor.nativeElement.innerHTML = this.pendingDescription;
      this.pendingDescription = '';
    }
  }

  /* -------- RICH TEXT EDITOR -------- */

  execCmd(cmd: string): void {
    document.execCommand(cmd, false, undefined);
    this.descEditor.nativeElement.focus();
    this.syncDescription();
  }

  execBlock(event: Event): void {
    const val = (event.target as HTMLSelectElement).value;
    document.execCommand('formatBlock', false, val);
    this.descEditor.nativeElement.focus();
    this.syncDescription();
  }

  onTextColorChange(event: Event): void {
    const val = (event.target as HTMLInputElement).value;
    document.execCommand('foreColor', false, val);
    const bar = document.getElementById('textColorBar');
    if (bar) bar.style.background = val;
    this.descEditor.nativeElement.focus();
    this.syncDescription();
  }

  onHlColorChange(event: Event): void {
    const val = (event.target as HTMLInputElement).value;
    document.execCommand('hiliteColor', false, val);
    const bar = document.getElementById('hlColorBar');
    if (bar) bar.style.background = val;
    this.descEditor.nativeElement.focus();
    this.syncDescription();
  }

  syncDescription(): void {
    this.form.description = this.descEditor.nativeElement.innerHTML;
  }

  get descLength(): number {
    return (this.descEditor?.nativeElement.textContent ?? this.form.description ?? '').length;
  }

  /* -------- AI ASSISTANT -------- */

  private buildAiPayload() {
    return {
      name: this.form.name,
      location: this.form.location,
      startDate: this.form.startDate,
      endDate: this.form.endDate,
      description: this.form.description,
      registrationOption: this.form.registrationOption,
      maxParticipants: this.isUnlimited ? null : this.form.maxParticipants
    };
  }

  private buildAiImagePayload() {
    return {
      ...this.buildAiPayload(),
      sourceImage: this.previewSrc || '',
      styleHint: 'real event photo, people, university atmosphere',
      posterMode: this.posterMode
    };
  }

  private setEditorDescription(text: string): void {
    const html = (text || '')
      .split(/\n{2,}/)
      .map(p => `<p>${this.escapeHtml(p.trim())}</p>`)
      .join('');

    this.form.description = html;
    if (this.descEditor?.nativeElement) {
      this.descEditor.nativeElement.innerHTML = html;
    }
  }

  private escapeHtml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  generateDescriptionAi(): void {
    if (!this.form.name?.trim()) {
      this.errorMsg = 'Ajoutez au moins le nom de l’événement avant de générer la description.';
      return;
    }

    this.aiLoading = 'generate';
    this.errorMsg = '';
    this.evenementService.generateDescriptionWithAi(this.buildAiPayload()).subscribe({
      next: (res) => {
        this.setEditorDescription(res.content);
        this.aiLoading = null;
      },
      error: () => {
        this.aiLoading = null;
        this.errorMsg = 'Impossible de générer la description avec AI.';
      }
    });
  }

  improveDescriptionAi(): void {
    this.syncDescription();
    if (!this.descLength) {
      this.errorMsg = 'Ajoutez une description avant de demander l’amélioration AI.';
      return;
    }

    this.aiLoading = 'improve';
    this.errorMsg = '';
    this.evenementService.improveDescriptionWithAi(this.buildAiPayload()).subscribe({
      next: (res) => {
        this.setEditorDescription(res.content);
        this.aiLoading = null;
      },
      error: () => {
        this.aiLoading = null;
        this.errorMsg = 'Impossible d’améliorer la description avec AI.';
      }
    });
  }

  generateTagsAi(): void {
    this.syncDescription();
    if (!this.form.name?.trim() && !this.descLength) {
      this.errorMsg = 'Ajoutez un nom ou une description avant de générer les tags.';
      return;
    }

    this.aiLoading = 'tags';
    this.errorMsg = '';
    this.evenementService.generateTagsWithAi(this.buildAiPayload()).subscribe({
      next: (res) => {
        this.aiTags = res.tags?.length ? res.tags : (res.content || '').split(',').map(t => t.trim()).filter(Boolean);
        this.aiLoading = null;
      },
      error: () => {
        this.aiLoading = null;
        this.errorMsg = 'Impossible de générer les tags avec AI.';
      }
    });
  }

  generateImageAi(): void {
    this.syncDescription();
    if (!this.form.name?.trim() && !this.descLength) {
      this.errorMsg = 'Ajoutez au moins un nom ou une description avant de générer l’image AI.';
      return;
    }

    this.aiLoading = 'image';
    this.errorMsg = '';
    this.successMsg = '';
    this.evenementService.generateImageWithAi(this.buildAiImagePayload()).subscribe({
      next: (res) => {
        this.previewSrc = res.imageDataUrl;
        this.form.imageUrl = res.imageDataUrl;
        this.aiImageProvider = res.provider || 'ai';
        this.aiLoading = null;
        this.successMsg = 'Image réelle trouvée rapidement.';
      },
      error: (err) => {
        this.aiLoading = null;
        this.errorMsg = err?.error?.message || err?.error?.error || 'Impossible de trouver une image réelle pour le moment.';
      }
    });
  }

  /* -------- IMAGE HANDLING -------- */

  triggerFileInput(): void {
    this.fileInput.nativeElement.click();
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length) return;
    const file = input.files[0];
    if (file.size > 10 * 1024 * 1024) {
      this.errorMsg = 'Image trop lourde (max 10 MB).';
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      this.rawImageSrc = e.target!.result as string;
      this.showImageModal = true;
      this.cropX = 0;
      this.cropY = 0;
    };
    reader.readAsDataURL(file);
    input.value = '';
  }

  onImageLoad(img: HTMLImageElement): void {
    this.imgNaturalW = img.naturalWidth;
    this.imgNaturalH = img.naturalHeight;
  }

  applyImage(): void {
    const canvas = document.createElement('canvas');
    const targetW = 800;
    const targetH = 450;
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d')!;

    const img = new Image();
    img.src = this.rawImageSrc;
    img.onload = () => {
      const srcRatio = img.naturalWidth / img.naturalHeight;
      const destRatio = targetW / targetH;
      let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
      if (srcRatio > destRatio) {
        sw = img.naturalHeight * destRatio;
        sx = (img.naturalWidth - sw) / 2;
      } else {
        sh = img.naturalWidth / destRatio;
        sy = (img.naturalHeight - sh) / 2;
      }
      ctx.drawImage(img, sx + this.cropX, sy + this.cropY, sw, sh, 0, 0, targetW, targetH);
      this.previewSrc = canvas.toDataURL('image/jpeg', 0.85);
      this.form.imageUrl = this.previewSrc;
      this.aiImageProvider = '';
      this.showImageModal = false;
    };
  }

  cancelImage(): void {
    this.showImageModal = false;
    this.rawImageSrc = '';
  }

  removeImage(): void {
    this.previewSrc = '';
    this.form.imageUrl = '';
    this.aiImageProvider = '';
  }

  /* -------- FORM -------- */

  onUnlimitedChange(val: boolean): void {
    this.isUnlimited = val;
    if (val) this.form.maxParticipants = null;
  }

  submit(): void {
    if (!this.form.name || !this.form.startDate || !this.form.endDate) {
      this.errorMsg = 'Les champs Name, Start date et End date sont obligatoires.';
      return;
    }
    this.loading = true;
    this.errorMsg = '';
    this.successMsg = '';

    const payload: Evenement = {
      ...this.form,
      maxParticipants: this.isUnlimited ? null : this.form.maxParticipants
    };

    const req = this.isEditMode && this.editId
      ? this.evenementService.updateEvenement(this.editId, payload)
      : this.evenementService.addEvenement(payload);

    req.subscribe({
      next: () => {
        this.loading = false;
        this.successMsg = this.isEditMode ? 'Événement mis à jour !' : 'Événement créé avec succès !';
        setTimeout(() => this.router.navigate(['/events']), 1200);
      },
      error: (err) => {
        this.loading = false;
        this.errorMsg = err?.error?.message || 'Une erreur est survenue.';
      }
    });
  }

  cancel(): void {
    this.router.navigate(['/events']);
  }
}

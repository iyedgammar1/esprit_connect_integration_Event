import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { FileUploadService, UploadResult } from '../../core/services/file-upload.service';
import { NotificationService } from '../../core/services/notification.service';
import { ResourceDto, ResourceService } from '../../core/services/resource.service';

@Component({
  selector: 'app-folder-detail',
  standalone: true,
  imports: [ReactiveFormsModule, DatePipe],
  templateUrl: './folder-detail.component.html',
  styleUrl: './folder-detail.component.scss',
})
export class FolderDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly resourcesApi = inject(ResourceService);
  private readonly notifications = inject(NotificationService);
  private readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);
  readonly fileUploadSvc = inject(FileUploadService);

  readonly user = this.auth.user;
  readonly isAdmin = this.auth.isAdmin;

  readonly folderId = signal<number | null>(null);
  readonly folder = signal<ResourceDto | null>(null);
  readonly children = signal<ResourceDto[]>([]);
  readonly loading = signal(true);
  readonly message = signal<string | null>(null);
  readonly error = signal<string | null>(null);

  readonly addOpen = signal(false);
  readonly uploading = signal(false);
  readonly uploadedFile = signal<UploadResult | null>(null);
  readonly uploadError = signal<string | null>(null);

  /** Input mode for the document : upload a file OR paste an external URL. */
  readonly inputMode = signal<'file' | 'url'>('file');

  readonly basePath = computed(() => (this.isAdmin() ? '/admin/resources' : '/user/resources'));

  readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(255)]],
    description: ['', [Validators.required, Validators.minLength(3)]],
    documentUrl: ['', [Validators.required, Validators.maxLength(1000)]],
    coverImageUrl: [''],
  });

  ngOnInit(): void {
    if (!this.user()) {
      this.router.navigateByUrl('/login');
      return;
    }
    const idParam = Number(this.route.snapshot.paramMap.get('folderId'));
    if (!idParam) {
      this.router.navigate([this.basePath()]);
      return;
    }
    this.folderId.set(idParam);
    this.reload();
  }

  reload(): void {
    const id = this.folderId();
    if (id == null) return;
    this.loading.set(true);
    this.error.set(null);

    this.resourcesApi.getById(id).subscribe({
      next: (f) => this.folder.set(f),
      error: () => this.folder.set(null),
    });

    this.resourcesApi.getChildren(id, 0, 100).subscribe({
      next: (page) => {
        this.children.set(page.content);
        this.loading.set(false);
      },
      error: () => {
        this.children.set([]);
        this.loading.set(false);
        this.error.set('Failed to load files from this folder.');
      },
    });
  }

  back(): void {
    this.router.navigate([this.basePath()]);
  }

  startAdd(): void {
    this.uploadedFile.set(null);
    this.uploadError.set(null);
    this.inputMode.set('file');
    this.form.reset({ title: '', description: '', documentUrl: '', coverImageUrl: '' });
    this.addOpen.set(true);
    this.message.set(null);
    this.error.set(null);
  }

  closeAdd(): void {
    this.addOpen.set(false);
    this.uploadedFile.set(null);
    this.uploadError.set(null);
    this.form.markAsUntouched();
  }

  /** Switch between "Upload file" and "External URL" — clears the previous value. */
  setInputMode(mode: 'file' | 'url'): void {
    if (this.inputMode() === mode) return;
    this.inputMode.set(mode);
    this.uploadedFile.set(null);
    this.uploadError.set(null);
    this.form.patchValue({ documentUrl: '', coverImageUrl: '' });
  }

  triggerFileInput(): void {
    const input = document.getElementById('folder-file-input') as HTMLInputElement | null;
    input?.click();
  }

  onFileChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.uploading.set(true);
    this.uploadError.set(null);
    this.fileUploadSvc.upload(file).subscribe({
      next: (res) => {
        this.uploadedFile.set(res);
        this.form.patchValue({
          documentUrl: res.url,
          coverImageUrl: res.coverUrl ?? '',
        });
        this.uploading.set(false);
      },
      error: (err) => {
        const msg = err?.error?.error ?? err?.message ?? 'Upload failed.';
        this.uploadError.set(msg);
        this.uploading.set(false);
        input.value = '';
      },
    });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const id = this.folderId();
    if (id == null) return;

    const v = this.form.getRawValue();
    this.resourcesApi
      .publish({
        title: v.title,
        description: v.description,
        documentUrl: v.documentUrl,
        coverImageUrl: v.coverImageUrl || undefined,
        parentId: id,
      })
      .subscribe({
        next: () => {
          this.message.set(
            this.isAdmin()
              ? 'File published in the folder.'
              : 'File submitted for admin review.',
          );
          this.notifications.requestRefresh();
          this.closeAdd();
          this.reload();
        },
        error: (err) => {
          const body = err?.error?.message ?? err?.error?.error ?? err?.error;
          this.error.set(typeof body === 'string' ? body : 'Failed to submit the file.');
        },
      });
  }

  openDocument(r: ResourceDto, ev?: Event): void {
    if (ev) ev.stopPropagation();
    if (!r.documentUrl) {
      this.error.set('Document unavailable.');
      return;
    }
    window.open(r.documentUrl, '_blank', 'noopener');
  }

  thumbStyle(r: ResourceDto): string {
    if (r.coverImageUrl) return `url("${r.coverImageUrl}")`;
    return 'linear-gradient(135deg, #93c5fd 0%, #60a5fa 100%)';
  }
}

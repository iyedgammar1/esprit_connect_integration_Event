import { DatePipe, SlicePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { FileUploadService, UploadResult } from '../../core/services/file-upload.service';
import { NotificationService } from '../../core/services/notification.service';
import { ResourceDto, ResourceService } from '../../core/services/resource.service';
import { AiChatSidebarComponent } from './ai-chat-sidebar/ai-chat-sidebar.component';

type SortKey = 'updated' | 'name' | 'items';
type ViewMode = 'grid' | 'list';

@Component({
  selector: 'app-resources',
  standalone: true,
  imports: [ReactiveFormsModule, DatePipe, SlicePipe, AiChatSidebarComponent],
  templateUrl: './resources.component.html',
  styleUrl: './resources.component.scss',
})
export class ResourcesComponent implements OnInit {
  private readonly resourcesApi = inject(ResourceService);
  private readonly notifications = inject(NotificationService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly fb = inject(FormBuilder);
  readonly fileUploadSvc = inject(FileUploadService);

  readonly user = this.auth.user;
  readonly isAdmin = this.auth.isAdmin;
  /** AI advisor is only available for students (role ROLE_STUDENT). */
  readonly isStudent = computed(() => this.user()?.role === 'ROLE_STUDENT');

  readonly all = signal<ResourceDto[]>([]);
  readonly mine = signal<ResourceDto[]>([]);
  readonly loading = signal(true);
  readonly message = signal<string | null>(null);
  readonly error = signal<string | null>(null);

  readonly sort = signal<SortKey>('updated');
  readonly view = signal<ViewMode>('grid');
  readonly search = signal('');
  readonly sortOpen = signal(false);

  readonly publishOpen = signal(false);
  readonly editingId = signal<number | null>(null);
  readonly showPendingOnly = signal(false);

  // ── File upload ───────────────────────────────────────────────────────────
  readonly uploading = signal(false);
  readonly uploadedFile = signal<UploadResult | null>(null);
  readonly uploadError = signal<string | null>(null);
  /** Nom du fichier existant quand on édite (extrait de l'URL) */
  readonly existingFileName = signal<string>('');

  // ── Review modal (admin: click notification → voir + approuver/refuser) ──
  readonly reviewOpen = signal(false);
  readonly reviewResource = signal<ResourceDto | null>(null);
  readonly reviewNote = signal('');
  readonly reviewSubmitting = signal(false);

  // Sur cette page on ne crée QUE des dossiers (admin uniquement).
  // documentUrl est désormais facultatif — un dossier n'a pas de fichier attaché.
  readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(255)]],
    description: ['', [Validators.required, Validators.minLength(3)]],
    documentUrl: [''],
    coverImageUrl: [''],
    itemCount: [0, [Validators.min(0)]],
  });

  readonly visible = computed(() => {
    const term = this.search().toLowerCase().trim();
    let list = [...this.all()];
    if (term) {
      list = list.filter(
        (r) =>
          r.title.toLowerCase().includes(term) ||
          r.description?.toLowerCase().includes(term) ||
          r.authorName?.toLowerCase().includes(term),
      );
    }
    if (this.showPendingOnly()) {
      list = list.filter((r) => r.status === 'PENDING');
    }
    switch (this.sort()) {
      case 'name':
        list.sort((a, b) => a.title.localeCompare(b.title));
        break;
      case 'items':
        list.sort((a, b) => (b.itemCount ?? 0) - (a.itemCount ?? 0));
        break;
      default:
        list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }
    return list;
  });

  readonly pendingCount = computed(
    () => this.all().filter((r) => r.status === 'PENDING').length,
  );

  readonly sortLabel = computed(() => {
    switch (this.sort()) {
      case 'name':
        return 'Name';
      case 'items':
        return 'Items count';
      default:
        return 'Last updated';
    }
  });

  ngOnInit(): void {
    if (!this.user()) {
      this.router.navigateByUrl('/login');
      return;
    }
    this.reload();
  }

  reload(): void {
    this.loading.set(true);
    this.error.set(null);

    if (this.isAdmin()) {
      this.resourcesApi.getAdminQueue(undefined, 0, 100).subscribe({
        next: (page) => {
          this.all.set(page.content);
          this.loading.set(false);

          // Ouvre le panneau de révision si on vient d'une notification
          const reviewId = Number(this.route.snapshot.queryParamMap.get('reviewId'));
          if (reviewId) {
            const r = page.content.find((x) => x.id === reviewId);
            if (r) this.openReview(r);
          }
        },
        error: () => {
          this.useDemo();
        },
      });
    } else {
      this.resourcesApi.getPublished(0, 100).subscribe({
        next: (page) => {
          this.all.set(page.content);
          this.loading.set(false);
        },
        error: () => this.useDemo(),
      });
      this.resourcesApi.getMine(0, 20).subscribe({
        next: (page) => this.mine.set(page.content),
        error: () => {},
      });
    }
  }

  private useDemo(): void {
    // Aucune donnée fictive — afficher l'état vide réel
    this.all.set([]);
    this.loading.set(false);
    this.error.set('Cannot reach the server. Please make sure the backend is running.');
  }

  toggleSort(): void {
    this.sortOpen.update((v) => !v);
  }

  pickSort(s: SortKey): void {
    this.sort.set(s);
    this.sortOpen.set(false);
  }

  setView(v: ViewMode): void {
    this.view.set(v);
  }

  togglePending(): void {
    this.showPendingOnly.update((v) => !v);
  }

  startCreate(): void {
    // Seuls les admins peuvent ouvrir le formulaire de création de dossier.
    if (!this.isAdmin()) return;
    this.editingId.set(null);
    this.uploadedFile.set(null);
    this.uploadError.set(null);
    this.existingFileName.set('');
    this.form.reset({ title: '', description: '', documentUrl: '', coverImageUrl: '', itemCount: 0 });
    this.publishOpen.set(true);
    this.message.set(null);
    this.error.set(null);
  }

  startEdit(r: ResourceDto): void {
    if (!this.isAdmin()) return;
    this.editingId.set(r.id);
    this.uploadedFile.set(null);
    // Affiche le nom du fichier existant (dernière partie de l'URL)
    const existingName = r.documentUrl
      ? decodeURIComponent(r.documentUrl.split('/').pop() ?? r.documentUrl)
      : '';
    this.existingFileName.set(existingName);
    this.form.reset({
      title: r.title,
      description: r.description,
      documentUrl: r.documentUrl,
      coverImageUrl: r.coverImageUrl ?? '',
      itemCount: r.itemCount ?? 1,
    });
    this.publishOpen.set(true);
  }

  closeForm(): void {
    this.publishOpen.set(false);
    this.editingId.set(null);
    this.uploadedFile.set(null);
    this.uploadError.set(null);
    this.existingFileName.set('');
    this.form.markAsUntouched();
  }

  /** Ouvre le dialog de sélection de fichier de façon fiable */
  triggerFileInput(): void {
    const input = document.getElementById('doc-file-input') as HTMLInputElement | null;
    input?.click();
  }

  /** Appelé quand l'utilisateur sélectionne un fichier */
  onFileChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    this.uploading.set(true);
    this.uploadError.set(null);
    this.error.set(null);
    this.fileUploadSvc.upload(file).subscribe({
      next: (res) => {
        this.uploadedFile.set(res);
        // Sur la page Resources, l'upload alimente UNIQUEMENT la couverture du dossier
        // (image ou 1ère page de PDF). Pas de documentUrl, car un dossier n'a pas de document.
        this.form.patchValue({
          coverImageUrl: res.coverUrl ?? res.url,
        });
        this.uploading.set(false);
      },
      error: (err) => {
        const msg = err?.error?.error ?? err?.message ?? 'Upload failed. Please check that the backend is running.';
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
    const v = this.form.getRawValue();
    const payload = {
      title: v.title,
      description: v.description,
      documentUrl: v.documentUrl || undefined,   // facultatif pour un dossier
      coverImageUrl: v.coverImageUrl || undefined,
      itemCount: v.itemCount,
      parentId: null,                            // dossier racine
    };

    const editing = this.editingId();
    if (editing != null && this.isAdmin()) {
      this.resourcesApi.update(editing, payload).subscribe({
        next: () => {
          this.message.set('Resource updated.');
          this.closeForm();
          this.reload();
        },
        error: () => {
          this.optimisticEdit(editing, payload);
          this.message.set('Resource updated (demo mode).');
          this.closeForm();
        },
      });
      return;
    }

    this.resourcesApi.publish(payload).subscribe({
      next: () => {
        this.message.set(
          this.isAdmin()
            ? 'Folder published.'
            : 'Submission sent. An administrator will validate your publication.',
        );
        this.notifications.requestRefresh();
        this.closeForm();
        this.reload();
      },
      error: (err) => {
        const body = err?.error?.message ?? err?.error;
        if (typeof body === 'string') {
          this.error.set(body);
        } else {
          this.optimisticAdd(payload);
          this.message.set(
            this.isAdmin()
              ? 'Folder added (demo mode).'
              : 'Submission sent for review (demo mode).',
          );
          this.closeForm();
        }
      },
    });
  }

  // ── Review modal ─────────────────────────────────────────────────────────

  openReview(r: ResourceDto): void {
    this.reviewResource.set(r);
    this.reviewNote.set('');
    this.reviewOpen.set(true);
  }

  closeReview(): void {
    this.reviewOpen.set(false);
    this.reviewResource.set(null);
    this.reviewNote.set('');
    this.reviewSubmitting.set(false);
    // Retire le query param reviewId sans recharger la page
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { reviewId: null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  approveReview(): void {
    const r = this.reviewResource();
    if (!r) return;
    this.reviewSubmitting.set(true);
    this.resourcesApi.process(r.id, { status: 'APPROVED' }).subscribe({
      next: () => {
        this.message.set(`✅ Resource "${r.title}" approved and published.`);
        this.notifications.requestRefresh();
        this.closeReview();
        this.reload();
      },
      error: () => {
        this.all.update((list) =>
          list.map((x) => (x.id === r.id ? { ...x, status: 'APPROVED' as const } : x)),
        );
        this.message.set('Resource approved (demo mode).');
        this.closeReview();
        this.reviewSubmitting.set(false);
      },
    });
  }

  rejectReview(): void {
    const r = this.reviewResource();
    if (!r) return;
    const note = this.reviewNote().trim() || undefined;
    this.reviewSubmitting.set(true);
    this.resourcesApi.process(r.id, { status: 'REJECTED', adminNote: note }).subscribe({
      next: () => {
        this.message.set(`❌ Resource "${r.title}" rejected.`);
        this.notifications.requestRefresh();
        this.closeReview();
        this.reload();
      },
      error: () => {
        this.all.update((list) =>
          list.map((x) =>
            x.id === r.id ? { ...x, status: 'REJECTED' as const, adminNote: note } : x,
          ),
        );
        this.message.set('Resource rejected (demo mode).');
        this.closeReview();
        this.reviewSubmitting.set(false);
      },
    });
  }

  // ── Existing approve / reject (from card icons) ───────────────────────────

  deleteResource(r: ResourceDto): void {
    if (!this.isAdmin()) return;
    if (!confirm(`Delete resource "${r.title}"?`)) return;
    this.resourcesApi.adminDelete(r.id).subscribe({
      next: () => {
        this.message.set('Resource deleted.');
        this.reload();
      },
      error: () => {
        this.all.update((list) => list.filter((x) => x.id !== r.id));
        this.message.set('Resource deleted (demo mode).');
      },
    });
  }

  approve(r: ResourceDto): void {
    if (!this.isAdmin()) return;
    this.resourcesApi.process(r.id, { status: 'APPROVED' }).subscribe({
      next: () => {
        this.message.set('Resource approved.');
        this.notifications.requestRefresh();
        this.reload();
      },
      error: () => {
        this.all.update((list) =>
          list.map((x) => (x.id === r.id ? { ...x, status: 'APPROVED' as const } : x)),
        );
        this.message.set('Resource approved (demo mode).');
      },
    });
  }

  reject(r: ResourceDto): void {
    if (!this.isAdmin()) return;
    const note = window.prompt('Rejection reason (optional):') ?? undefined;
    this.resourcesApi.process(r.id, { status: 'REJECTED', adminNote: note }).subscribe({
      next: () => {
        this.message.set('Resource rejected.');
        this.notifications.requestRefresh();
        this.reload();
      },
      error: () => {
        this.all.update((list) =>
          list.map((x) => (x.id === r.id ? { ...x, status: 'REJECTED' as const, adminNote: note } : x)),
        );
        this.message.set('Resource rejected (demo mode).');
      },
    });
  }

  trackById(_i: number, r: ResourceDto) {
    return r.id;
  }

  /**
   * Behaviour when clicking a card:
   *  - If it's a folder (isFolder OR no documentUrl) → open the detail page.
   *  - Otherwise → open the document in a new tab.
   */
  openDocument(r: ResourceDto, ev?: Event): void {
    if (ev) ev.stopPropagation();
    const isFolder = r.isFolder || !r.documentUrl;
    if (isFolder) {
      const base = this.isAdmin() ? '/admin/resources' : '/user/resources';
      this.router.navigate([base, r.id]);
      return;
    }
    if (!r.documentUrl) {
      this.error.set('No document attached to this resource.');
      return;
    }
    window.open(r.documentUrl, '_blank', 'noopener');
  }

  logout(): void {
    this.auth.logout();
    this.router.navigateByUrl('/login');
  }

  setSearch(value: string): void {
    this.search.set(value);
  }

  private optimisticAdd(payload: {
    title: string;
    description: string;
    documentUrl?: string;
    coverImageUrl?: string;
    itemCount?: number;
  }): void {
    const u = this.user();
    const id = Math.max(0, ...this.all().map((r) => r.id)) + 1;
    const fresh: ResourceDto = {
      id,
      title: payload.title,
      description: payload.description,
      documentUrl: payload.documentUrl ?? '',
      coverImageUrl: payload.coverImageUrl ?? '',
      itemCount: payload.itemCount ?? 0,
      status: this.isAdmin() ? 'APPROVED' : 'PENDING',
      authorName: u?.email ?? 'Inconnu',
      authorRole: u?.role,
      createdAt: new Date().toISOString(),
      isFolder: true,
    };
    this.all.update((list) => [fresh, ...list]);
  }

  private optimisticEdit(
    id: number,
    payload: {
      title: string;
      description: string;
      documentUrl?: string;
      coverImageUrl?: string;
      itemCount?: number;
    },
  ): void {
    this.all.update((list) =>
      list.map((r) =>
        r.id === id
          ? {
              ...r,
              title: payload.title,
              description: payload.description,
              documentUrl: payload.documentUrl ?? r.documentUrl,
              coverImageUrl: payload.coverImageUrl ?? '',
              itemCount: payload.itemCount ?? r.itemCount,
            }
          : r,
      ),
    );
  }

  coverStyle(r: ResourceDto): string {
    if (r.coverImageUrl) return `url("${r.coverImageUrl}")`;
    const palette = [
      'linear-gradient(135deg, #1e293b 0%, #475569 100%)',
      'linear-gradient(135deg, #16a34a 0%, #4ade80 100%)',
      'linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%)',
      'linear-gradient(135deg, #b91c1c 0%, #f87171 100%)',
      'linear-gradient(135deg, #7c2d12 0%, #ea580c 100%)',
      'linear-gradient(135deg, #0f766e 0%, #2dd4bf 100%)',
    ];
    return palette[r.id % palette.length];
  }
}

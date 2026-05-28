import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NotificationService } from '../../core/services/notification.service';
import { ResourceDto, ResourceService } from '../../core/services/resource.service';

@Component({
  selector: 'app-admin-resources',
  standalone: true,
  imports: [DatePipe, RouterLink, ReactiveFormsModule],
  templateUrl: './admin-resources.component.html',
  styleUrl: './admin-resources.component.scss',
})
export class AdminResourcesComponent implements OnInit {
  private readonly resourcesApi = inject(ResourceService);
  private readonly notifications = inject(NotificationService);
  private readonly fb = inject(FormBuilder);

  readonly queue = signal<ResourceDto[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly message = signal<string | null>(null);
  readonly filter = signal<'PENDING' | 'ALL'>('PENDING');
  readonly addOpen = signal(false);

  readonly addForm = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(255)]],
    description: ['', [Validators.required, Validators.minLength(10)]],
    documentUrl: ['', [Validators.required, Validators.maxLength(1000)]],
    coverImageUrl: [''],
    itemCount: [1, [Validators.min(1)]],
  });

  ngOnInit(): void {
    this.load();
  }

  setFilter(f: 'PENDING' | 'ALL'): void {
    this.filter.set(f);
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    const status = this.filter() === 'PENDING' ? 'PENDING' : undefined;
    this.resourcesApi.getAdminQueue(status, 0, 50).subscribe({
      next: (page) => {
        this.queue.set(page.content);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Accès refusé ou serveur indisponible. Connecte-toi avec un compte ADMIN.');
        this.loading.set(false);
      },
    });
  }

  toggleAdd(): void {
    this.addOpen.update((v) => !v);
    this.message.set(null);
    this.error.set(null);
  }

  addResource(): void {
    if (this.addForm.invalid) {
      this.addForm.markAllAsTouched();
      return;
    }
    const v = this.addForm.getRawValue();
    this.resourcesApi
      .publish({
        title: v.title,
        description: v.description,
        documentUrl: v.documentUrl,
        coverImageUrl: v.coverImageUrl || undefined,
        itemCount: v.itemCount,
      })
      .subscribe({
        next: () => {
          this.message.set('Ressource ajoutée et publiée directement.');
          this.addForm.reset({ title: '', description: '', documentUrl: '', coverImageUrl: '', itemCount: 1 });
          this.addOpen.set(false);
          this.notifications.requestRefresh();
          this.load();
        },
        error: (err) => {
          const body = err?.error?.message ?? err?.error;
          this.error.set(typeof body === 'string' ? body : 'Échec de la publication.');
        },
      });
  }

  approve(id: number): void {
    this.process(id, 'APPROVED');
  }

  reject(id: number): void {
    const note = window.prompt('Motif du refus (optionnel) :') ?? undefined;
    this.process(id, 'REJECTED', note);
  }

  deleteResource(id: number): void {
    if (!confirm('Supprimer définitivement cette ressource ?')) return;
    this.resourcesApi.adminDelete(id).subscribe({
      next: () => {
        this.message.set('Ressource supprimée.');
        this.notifications.requestRefresh();
        this.load();
      },
      error: () => this.error.set('Échec de la suppression.'),
    });
  }

  private process(id: number, status: 'APPROVED' | 'REJECTED', adminNote?: string): void {
    this.resourcesApi.process(id, { status, adminNote }).subscribe({
      next: () => {
        this.message.set(status === 'APPROVED' ? 'Ressource approuvée.' : 'Ressource refusée.');
        this.notifications.requestRefresh();
        this.load();
      },
      error: () => this.error.set('Échec du traitement.'),
    });
  }
}


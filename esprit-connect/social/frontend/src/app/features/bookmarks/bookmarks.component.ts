import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Post } from '../../core/models/post.model';
import { BookmarkService } from '../../core/services/bookmark.service';
import { PostCardComponent } from '../../shared/components/post-card.component';

@Component({
  selector: 'app-bookmarks',
  standalone: true,
  imports: [CommonModule, RouterModule, PostCardComponent],
  template: `
<div style="min-height:100vh;background:#f1f5f9;padding:24px 16px">
  <div style="max-width:680px;margin:0 auto">

    <div class="d-flex align-items-center gap-3 mb-4">
      <a routerLink="/feed"
         style="width:36px;height:36px;border-radius:50%;background:#fff;border:1px solid #e2e8f0;
                display:flex;align-items:center;justify-content:center;color:#475569;text-decoration:none">
        <i class="bi bi-arrow-left"></i>
      </a>
      <div>
        <h1 style="margin:0;font-size:1.25rem;font-weight:700;color:#1e293b">
          <i class="bi bi-bookmark-fill me-2" style="color:#ED1C24"></i>Publications enregistrées
        </h1>
        <p style="margin:0;font-size:0.8rem;color:#94a3b8">{{ posts.length }} publication{{ posts.length !== 1 ? 's' : '' }} sauvegardée{{ posts.length !== 1 ? 's' : '' }}</p>
      </div>
    </div>

    <div *ngIf="loading" class="text-center py-5">
      <div class="spinner-border text-danger"></div>
    </div>

    <div *ngIf="!loading && posts.length === 0" class="text-center py-5">
      <i class="bi bi-bookmark" style="font-size:3rem;color:#cbd5e1"></i>
      <p style="color:#94a3b8;margin-top:12px">Aucune publication enregistrée</p>
      <a routerLink="/feed" class="btn btn-danger btn-sm rounded-pill px-4 mt-2">Explorer le fil</a>
    </div>

    <div *ngFor="let post of posts">
      <app-post-card [post]="post" (postDeleted)="onDeleted($event)"></app-post-card>
    </div>

  </div>
</div>
  `
})
export class BookmarksComponent implements OnInit {
  posts: Post[] = [];
  loading = true;

  constructor(private bookmarkService: BookmarkService) {}

  ngOnInit(): void {
    this.bookmarkService.getMyBookmarks().subscribe({
      next: posts => { this.posts = posts; this.loading = false; },
      error: () => { this.loading = false; }
    });
  }

  onDeleted(id: number): void {
    this.posts = this.posts.filter(p => p.id !== id);
  }
}

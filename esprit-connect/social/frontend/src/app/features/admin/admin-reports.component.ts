import { Component, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Report } from '../../core/models/auth.model';
import { ReportService } from '../../core/services/report.service';
import { PostService } from '../../core/services/post.service';
import { Post } from '../../core/models/post.model';

@Component({
  selector: 'app-admin-reports',
  standalone: true,
  imports: [CommonModule, FormsModule, DatePipe],
  templateUrl: './admin-reports.component.html'
})
export class AdminReportsComponent implements OnInit {
  reports: Report[] = [];
  allPosts: Post[] = [];
  loading = false;
  activeTab: 'reports' | 'posts' = 'reports';
  page = 0;
  totalPages = 1;

  constructor(
    private reportService: ReportService,
    private postService: PostService
  ) {}

  ngOnInit(): void {
    this.loadPendingReports();
    this.loadAllPosts();
  }

  loadPendingReports(): void {
    this.loading = true;
    this.reportService.getPendingReports(this.page).subscribe({
      next: res => {
        this.reports = res.content;
        this.totalPages = res.totalPages;
        this.loading = false;
      }
    });
  }

  loadAllPosts(): void {
    this.postService.getAllPostsAdmin().subscribe({
      next: res => { this.allPosts = res.content; }
    });
  }

  resolve(report: Report, status: string): void {
    this.reportService.resolveReport(report.id, status).subscribe({
      next: updated => {
        const idx = this.reports.findIndex(r => r.id === report.id);
        if (idx !== -1) this.reports[idx] = updated;
      }
    });
  }

  hidePost(post: Post): void {
    this.postService.hidePost(post.id).subscribe({
      next: updated => {
        const idx = this.allPosts.findIndex(p => p.id === post.id);
        if (idx !== -1) this.allPosts[idx] = updated;
      }
    });
  }

  restorePost(post: Post): void {
    this.postService.restorePost(post.id).subscribe({
      next: updated => {
        const idx = this.allPosts.findIndex(p => p.id === post.id);
        if (idx !== -1) this.allPosts[idx] = updated;
      }
    });
  }

  get hiddenPostsCount(): number {
    return this.allPosts.filter(p => p.status === 'HIDDEN').length;
  }

  statusBadge(status: string): string {
    const map: Record<string, string> = {
      PENDING: 'warning', REVIEWED: 'info', RESOLVED: 'success', DISMISSED: 'secondary'
    };
    return map[status] || 'light';
  }
}

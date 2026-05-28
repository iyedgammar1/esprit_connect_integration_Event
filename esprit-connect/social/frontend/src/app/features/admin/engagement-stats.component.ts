import { Component, OnInit, ViewChild, ElementRef, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Chart, ChartConfiguration, registerables } from 'chart.js';
import { PostService } from '../../core/services/post.service';
import { StatsResponse } from '../../core/models/post.model';

Chart.register(...registerables);

@Component({
  selector: 'app-engagement-stats',
  standalone: true,
  imports: [CommonModule, RouterModule],
  styles: [`
    .stat-card { background:#fff; border-radius:14px; border:1px solid #e2e8f0;
      padding:18px 20px; box-shadow:0 1px 4px rgba(0,0,0,0.06); transition:transform .15s, box-shadow .15s; }
    .stat-card:hover { transform:translateY(-2px); box-shadow:0 6px 18px rgba(0,0,0,0.08); }
    .stat-value { font-size:1.9rem; font-weight:800; line-height:1; color:#1e293b; }
    .stat-label { font-size:0.72rem; font-weight:600; text-transform:uppercase;
      letter-spacing:0.07em; color:#94a3b8; margin-top:4px; }
    .stat-sub { font-size:0.72rem; color:#64748b; margin-top:2px; }
    .stat-icon { width:44px; height:44px; border-radius:12px; display:flex; align-items:center;
      justify-content:center; font-size:1.2rem; flex-shrink:0; }
    .chart-card { background:#fff; border-radius:14px; border:1px solid #e2e8f0;
      padding:18px 20px; box-shadow:0 1px 4px rgba(0,0,0,0.06); height:100%; }
    .chart-card h6 { color:#1e293b; font-weight:700; font-size:0.95rem; margin-bottom:14px; }
    .user-row { display:flex; align-items:center; gap:10px; padding:8px 0; border-bottom:1px solid #f1f5f9; }
    .user-row:last-child { border-bottom:none; }
    .rank-badge { width:24px; height:24px; border-radius:50%; background:#FFF5F5; color:#ED1C24;
      font-size:0.75rem; font-weight:700; display:flex; align-items:center; justify-content:center; flex-shrink:0; }
    .rank-badge.gold { background:#FEF3C7; color:#D97706; }
    .rank-badge.silver { background:#E2E8F0; color:#475569; }
    .rank-badge.bronze { background:#FED7AA; color:#C2410C; }
    .btn-refresh { background:#fff; border:1px solid #e2e8f0; border-radius:8px;
      padding:6px 14px; font-size:0.85rem; color:#475569; transition:0.15s; }
    .btn-refresh:hover { background:#f8fafc; color:#1e293b; }
    .btn-refresh:disabled { opacity:0.6; cursor:not-allowed; }
    .empty-state { text-align:center; padding:40px 20px; color:#94a3b8; }
    .empty-state i { font-size:2.5rem; opacity:0.4; }
  `],
  template: `
    <div class="container-xl py-4" style="max-width:1200px">

      <!-- Header -->
      <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-4">
        <div>
          <h4 class="fw-bold mb-0" style="color:#1e293b">
            <i class="bi bi-bar-chart-fill me-2" style="color:#ED1C24"></i>Statistiques d'engagement
          </h4>
          <p class="text-muted small mb-0">Vue d'ensemble de l'activité de la plateforme</p>
        </div>
        <div class="d-flex gap-2">
          <a routerLink="/feed" class="btn-refresh" title="Retour au fil d'actualité">
            <i class="bi bi-arrow-left me-1"></i>Fil
          </a>
          <button class="btn-refresh" (click)="refresh()" [disabled]="loading">
            <i class="bi bi-arrow-clockwise me-1" [class.spin]="loading"></i>Actualiser
          </button>
          <a routerLink="/admin/reports" class="btn-refresh">
            <i class="bi bi-shield-exclamation me-1"></i>Modération
          </a>
        </div>
      </div>

      <!-- Loading -->
      <div *ngIf="loading && !stats" class="text-center py-5">
        <div class="spinner-border" style="width:2.5rem;height:2.5rem;color:#ED1C24"></div>
        <div class="text-muted small mt-2">Chargement des statistiques…</div>
      </div>

      <!-- Error -->
      <div *ngIf="error" class="alert alert-danger d-flex align-items-center gap-2">
        <i class="bi bi-exclamation-triangle-fill"></i>
        <span>Impossible de charger les statistiques. Vérifiez que vous êtes connecté en tant qu'administrateur.</span>
      </div>

      <div *ngIf="stats">

        <!-- KPI cards -->
        <div class="row g-3 mb-4">
          <div class="col-6 col-md-4 col-lg-2">
            <div class="stat-card d-flex align-items-center gap-3">
              <div class="stat-icon" style="background:#FFF5F5"><i class="bi bi-file-post-fill" style="color:#ED1C24"></i></div>
              <div>
                <div class="stat-value">{{ stats.totalPosts }}</div>
                <div class="stat-label">Publications</div>
              </div>
            </div>
          </div>
          <div class="col-6 col-md-4 col-lg-2">
            <div class="stat-card d-flex align-items-center gap-3">
              <div class="stat-icon" style="background:#f0fdf4"><i class="bi bi-chat-dots-fill" style="color:#16a34a"></i></div>
              <div>
                <div class="stat-value">{{ stats.totalComments }}</div>
                <div class="stat-label">Commentaires</div>
              </div>
            </div>
          </div>
          <div class="col-6 col-md-4 col-lg-2">
            <div class="stat-card d-flex align-items-center gap-3">
              <div class="stat-icon" style="background:#fdf4ff"><i class="bi bi-heart-fill" style="color:#9333ea"></i></div>
              <div>
                <div class="stat-value">{{ stats.totalReactions }}</div>
                <div class="stat-label">Réactions</div>
              </div>
            </div>
          </div>
          <div class="col-6 col-md-4 col-lg-2">
            <div class="stat-card d-flex align-items-center gap-3">
              <div class="stat-icon" style="background:#eff6ff"><i class="bi bi-people-fill" style="color:#2563eb"></i></div>
              <div>
                <div class="stat-value">{{ stats.totalUsers }}</div>
                <div class="stat-label">Utilisateurs</div>
              </div>
            </div>
          </div>
          <div class="col-6 col-md-4 col-lg-2">
            <div class="stat-card d-flex align-items-center gap-3">
              <div class="stat-icon" style="background:#fff7ed"><i class="bi bi-flag-fill" style="color:#ea580c"></i></div>
              <div>
                <div class="stat-value">{{ stats.pendingReports }}</div>
                <div class="stat-label">En attente</div>
                <div class="stat-sub">/ {{ stats.totalReports }} signalements</div>
              </div>
            </div>
          </div>
          <div class="col-6 col-md-4 col-lg-2">
            <div class="stat-card d-flex align-items-center gap-3">
              <div class="stat-icon" style="background:#fef3c7"><i class="bi bi-trophy-fill" style="color:#D97706"></i></div>
              <div>
                <div class="stat-value">{{ engagementRate }}</div>
                <div class="stat-label">Engagement</div>
                <div class="stat-sub">interactions / post</div>
              </div>
            </div>
          </div>
        </div>

        <!-- Timeline -->
        <div class="row g-3 mb-3">
          <div class="col-12">
            <div class="chart-card">
              <h6><i class="bi bi-graph-up-arrow me-2" style="color:#ED1C24"></i>Publications sur 30 jours</h6>
              <div style="position:relative;height:240px">
                <canvas #timelineChart></canvas>
              </div>
            </div>
          </div>
        </div>

        <!-- Charts row -->
        <div class="row g-3 mb-3">
          <div class="col-md-6 col-lg-4">
            <div class="chart-card">
              <h6>Répartition de l'engagement</h6>
              <div style="position:relative;height:240px">
                <canvas #doughnutChart></canvas>
              </div>
            </div>
          </div>
          <div class="col-md-6 col-lg-4">
            <div class="chart-card">
              <h6>Types de publications</h6>
              <div *ngIf="hasPostTypes; else emptyTypes" style="position:relative;height:240px">
                <canvas #postTypeChart></canvas>
              </div>
              <ng-template #emptyTypes><div class="empty-state"><i class="bi bi-pie-chart"></i><div class="small mt-1">Aucune donnée</div></div></ng-template>
            </div>
          </div>
          <div class="col-md-6 col-lg-4">
            <div class="chart-card">
              <h6>Utilisateurs par rôle</h6>
              <div *ngIf="hasRoles; else emptyRoles" style="position:relative;height:240px">
                <canvas #roleChart></canvas>
              </div>
              <ng-template #emptyRoles><div class="empty-state"><i class="bi bi-people"></i><div class="small mt-1">Aucune donnée</div></div></ng-template>
            </div>
          </div>
        </div>

        <!-- Reactions + Top authors -->
        <div class="row g-3 mb-3">
          <div class="col-lg-5">
            <div class="chart-card">
              <h6>Types de réactions</h6>
              <div *ngIf="hasReactions; else emptyReactions" style="position:relative;height:260px">
                <canvas #reactionChart></canvas>
              </div>
              <ng-template #emptyReactions><div class="empty-state"><i class="bi bi-emoji-smile"></i><div class="small mt-1">Aucune réaction</div></div></ng-template>
            </div>
          </div>
          <div class="col-lg-7">
            <div class="chart-card">
              <h6>Top 10 auteurs</h6>
              <div *ngIf="stats.topUsers.length; else emptyTop" style="position:relative;height:260px">
                <canvas #barChart></canvas>
              </div>
              <ng-template #emptyTop><div class="empty-state"><i class="bi bi-trophy"></i><div class="small mt-1">Aucun auteur</div></div></ng-template>
            </div>
          </div>
        </div>

        <!-- Top users table -->
        <div class="chart-card" *ngIf="stats.topUsers.length">
          <h6><i class="bi bi-trophy-fill me-2" style="color:#D97706"></i>Classement des auteurs</h6>
          <div *ngFor="let u of stats.topUsers; let i = index" class="user-row">
            <span class="rank-badge" [ngClass]="{'gold': i===0, 'silver': i===1, 'bronze': i===2}">{{ i + 1 }}</span>
            <div class="ec-avatar ec-avatar-sm" [ngClass]="avatarClass(u.userName)">{{ u.userName.charAt(0) | uppercase }}</div>
            <span class="fw-semibold flex-grow-1" style="font-size:0.9rem;color:#1e293b">{{ u.userName }}</span>
            <div class="d-flex align-items-center gap-2" style="min-width:140px">
              <div class="rounded" style="height:8px;background:linear-gradient(90deg,#ED1C24,#f97316)"
                   [style.width]="barWidth(u.postCount) + 'px'"></div>
              <span class="text-muted" style="font-size:0.82rem;min-width:30px;text-align:right">{{ u.postCount }}</span>
            </div>
          </div>
        </div>

      </div>
    </div>

    <style>
      .spin { animation: spin 1s linear infinite; display:inline-block; }
      @keyframes spin { to { transform: rotate(360deg); } }
    </style>
  `
})
export class EngagementStatsComponent implements OnInit, OnDestroy {
  @ViewChild('doughnutChart') doughnutRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('barChart') barRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('timelineChart') timelineRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('postTypeChart') postTypeRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('reactionChart') reactionRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('roleChart') roleRef!: ElementRef<HTMLCanvasElement>;

  stats: StatsResponse | null = null;
  loading = true;
  error = false;
  private charts: Chart[] = [];

  private readonly typeColors: Record<string, string> = {
    TEXT: '#3b82f6', IMAGE: '#10b981', ARTICLE: '#8b5cf6', JOB_SHARE: '#f59e0b'
  };
  private readonly reactionColors: Record<string, string> = {
    LIKE: '#3b82f6', LOVE: '#ef4444', HAHA: '#facc15', WOW: '#f97316',
    SAD: '#64748b', ANGRY: '#dc2626', CONGRATS: '#10b981', SUPPORT: '#8b5cf6'
  };
  private readonly roleColors: Record<string, string> = {
    STUDENT: '#3b82f6', ALUMNI: '#10b981', RECRUITER: '#f59e0b', ADMIN: '#ED1C24'
  };

  constructor(private postService: PostService) {}

  ngOnInit(): void { this.load(); }

  ngOnDestroy(): void { this.destroyCharts(); }

  refresh(): void { this.load(); }

  private load(): void {
    this.loading = true;
    this.error = false;
    this.postService.getStats().subscribe({
      next: s => {
        this.stats = s;
        this.loading = false;
        this.destroyCharts();
        setTimeout(() => this.buildCharts(), 50);
      },
      error: () => { this.loading = false; this.error = true; }
    });
  }

  private destroyCharts(): void {
    this.charts.forEach(c => c.destroy());
    this.charts = [];
  }

  get hasPostTypes(): boolean { return !!this.stats && Object.keys(this.stats.postsByType || {}).length > 0; }
  get hasReactions(): boolean { return !!this.stats && Object.keys(this.stats.reactionsByType || {}).length > 0; }
  get hasRoles(): boolean { return !!this.stats && Object.keys(this.stats.usersByRole || {}).length > 0; }

  get engagementRate(): string {
    if (!this.stats || this.stats.totalPosts === 0) return '0';
    const rate = (this.stats.totalComments + this.stats.totalReactions) / this.stats.totalPosts;
    return rate.toFixed(1);
  }

  private buildCharts(): void {
    if (!this.stats) return;
    this.buildTimeline();
    this.buildDoughnut();
    if (this.hasPostTypes) this.buildPostType();
    if (this.hasReactions) this.buildReactions();
    if (this.hasRoles) this.buildRoles();
    if (this.stats.topUsers.length) this.buildBar();
  }

  private buildTimeline(): void {
    if (!this.timelineRef) return;
    const data = this.stats!.postsTimeline || [];
    const cfg: ChartConfiguration<'line'> = {
      type: 'line',
      data: {
        labels: data.map(p => this.shortDate(p.date)),
        datasets: [{
          label: 'Publications',
          data: data.map(p => p.count),
          borderColor: '#ED1C24',
          backgroundColor: 'rgba(237,28,36,0.12)',
          fill: true, tension: 0.35, borderWidth: 2,
          pointRadius: 2, pointHoverRadius: 5, pointBackgroundColor: '#ED1C24'
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { mode: 'index', intersect: false } },
        scales: {
          y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: '#f1f5f9' } },
          x: { grid: { display: false }, ticks: { maxRotation: 0, autoSkip: true, maxTicksLimit: 10 } }
        }
      }
    };
    this.charts.push(new Chart(this.timelineRef.nativeElement, cfg));
  }

  private buildDoughnut(): void {
    if (!this.doughnutRef) return;
    const s = this.stats!;
    const cfg: ChartConfiguration<'doughnut'> = {
      type: 'doughnut',
      data: {
        labels: ['Publications', 'Commentaires', 'Réactions'],
        datasets: [{
          data: [s.totalPosts, s.totalComments, s.totalReactions],
          backgroundColor: ['#ED1C24', '#16a34a', '#9333ea'],
          borderWidth: 0, hoverOffset: 8
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false, cutout: '62%',
        plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 11 } } } }
      }
    };
    this.charts.push(new Chart(this.doughnutRef.nativeElement, cfg));
  }

  private buildPostType(): void {
    if (!this.postTypeRef) return;
    const entries = Object.entries(this.stats!.postsByType);
    const cfg: ChartConfiguration<'doughnut'> = {
      type: 'doughnut',
      data: {
        labels: entries.map(([k]) => this.prettyType(k)),
        datasets: [{
          data: entries.map(([, v]) => v),
          backgroundColor: entries.map(([k]) => this.typeColors[k] || '#94a3b8'),
          borderWidth: 0, hoverOffset: 8
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false, cutout: '55%',
        plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 11 } } } }
      }
    };
    this.charts.push(new Chart(this.postTypeRef.nativeElement, cfg));
  }

  private buildReactions(): void {
    if (!this.reactionRef) return;
    const entries = Object.entries(this.stats!.reactionsByType);
    const cfg: ChartConfiguration<'bar'> = {
      type: 'bar',
      data: {
        labels: entries.map(([k]) => k),
        datasets: [{
          label: 'Réactions',
          data: entries.map(([, v]) => v),
          backgroundColor: entries.map(([k]) => this.reactionColors[k] || '#94a3b8'),
          borderRadius: 6
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false, indexAxis: 'y',
        plugins: { legend: { display: false } },
        scales: {
          x: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: '#f1f5f9' } },
          y: { grid: { display: false } }
        }
      }
    };
    this.charts.push(new Chart(this.reactionRef.nativeElement, cfg));
  }

  private buildRoles(): void {
    if (!this.roleRef) return;
    const entries = Object.entries(this.stats!.usersByRole);
    const cfg: ChartConfiguration<'pie'> = {
      type: 'pie',
      data: {
        labels: entries.map(([k]) => k),
        datasets: [{
          data: entries.map(([, v]) => v),
          backgroundColor: entries.map(([k]) => this.roleColors[k] || '#94a3b8'),
          borderWidth: 0
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 11 } } } }
      }
    };
    this.charts.push(new Chart(this.roleRef.nativeElement, cfg));
  }

  private buildBar(): void {
    if (!this.barRef) return;
    const top = this.stats!.topUsers.slice(0, 10);
    const cfg: ChartConfiguration<'bar'> = {
      type: 'bar',
      data: {
        labels: top.map(u => u.userName.split(' ')[0]),
        datasets: [{
          label: 'Publications',
          data: top.map(u => u.postCount),
          backgroundColor: top.map((_, i) => `hsl(${0 + i * 8}, 75%, ${55 + i * 1.5}%)`),
          borderRadius: 6
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: '#f1f5f9' } },
          x: { grid: { display: false } }
        }
      }
    };
    this.charts.push(new Chart(this.barRef.nativeElement, cfg));
  }

  barWidth(count: number): number {
    const max = this.stats?.topUsers[0]?.postCount || 1;
    return Math.round((count / max) * 120);
  }

  avatarClass(name: string): string {
    return 'av-' + (name || 'U').charAt(0).toLowerCase();
  }

  private prettyType(t: string): string {
    const map: Record<string, string> = {
      TEXT: 'Texte', IMAGE: 'Image', ARTICLE: 'Article', JOB_SHARE: 'Offre'
    };
    return map[t] || t;
  }

  private shortDate(iso: string): string {
    const d = new Date(iso);
    return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
  }
}

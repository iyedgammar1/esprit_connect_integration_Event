import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { PostService } from '../../core/services/post.service';
import { Post } from '../../core/models/post.model';

interface Member {
  name: string; role: string; cls: string; online: boolean;
}
interface JobCard {
  logo: string; logoColor: string; title: string; company: string; location: string; type: string;
}
interface Resource {
  icon: string; color: string; title: string; category: string;
}

const MEMBERS: Member[] = [
  { name: 'Salsabil Kachouti', role: 'Software Engineer',              cls: 'av-s', online: true  },
  { name: 'Eya Nasri',         role: 'ERP-Business Intelligence Eng.', cls: 'av-e', online: true  },
  { name: 'Oumayma Belhaj',    role: 'Data Scientist',                 cls: 'av-o', online: false },
  { name: 'Rami Chabbi',       role: 'DevOps Engineer',                cls: 'av-r', online: true  },
  { name: 'Nour Hamdi',        role: 'Recruiter — TechCorp',           cls: 'av-n', online: true  },
  { name: 'Aziz Gharbi',       role: 'Full-Stack Developer',           cls: 'av-a', online: false },
];

const ONLINE: Member[] = [
  { name: 'Ahmed B.',   cls: 'av-a', role: '', online: true },
  { name: 'Sara M.',    cls: 'av-s', role: '', online: true },
  { name: 'Khalil T.', cls: 'av-k', role: '', online: true },
  { name: 'Nour R.',   cls: 'av-n', role: '', online: true },
  { name: 'Fatma Z.',  cls: 'av-f', role: '', online: true },
  { name: 'Aziz L.',   cls: 'av-a', role: '', online: true },
  { name: 'Rami C.',   cls: 'av-r', role: '', online: true },
  { name: 'Ines W.',   cls: 'av-i', role: '', online: true },
];

const JOBS: JobCard[] = [
  { logo: 'DR', logoColor: '#e11d48', title: 'Offre de stage PFE',           company: 'Dada Rent a Car', location: 'El Aouina, Tunis',  type: 'Stage'  },
  { logo: 'KP', logoColor: '#7c3aed', title: 'Offre de stage — Stage…',      company: 'KPS Groupe',      location: 'Tunis, Tunisie',     type: 'Stage'  },
  { logo: 'KP', logoColor: '#7c3aed', title: 'STAGIAIRE PFE / Business…',    company: 'KPS Groupe',      location: 'Tunis, Tunisie',     type: 'Stage'  },
  { logo: 'FN', logoColor: '#f97316', title: 'Offre de stage — Fnac T…',     company: 'Fnac Tunisie',    location: 'Tunis',              type: 'Stage'  },
  { logo: 'MU', logoColor: '#0ea5e9', title: 'Offre d\'emploi',              company: 'Murex',           location: 'Tunis',              type: 'CDI'    },
  { logo: 'NA', logoColor: '#10b981', title: 'Offres d\'emploi',             company: 'Nagarro',         location: 'Tunis',              type: 'CDI'    },
];

const RESOURCES: Resource[] = [
  { icon: 'bi-book-fill',         color: '#3b82f6', title: 'PFE book — Tunisie Télécom',  category: 'Guide PFE'    },
  { icon: 'bi-journal-richtext',  color: '#8b5cf6', title: 'Catalogue de PFE — Aiventu',  category: 'Catalogue'    },
  { icon: 'bi-bar-chart-fill',    color: '#f59e0b', title: 'Rapport Annuel Esprit 2024',  category: 'Rapport'      },
  { icon: 'bi-mortarboard-fill',  color: '#10b981', title: 'Guide des Masters 2024–25',   category: 'Formation'    },
];

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
<div class="esprit-feed-layout">

  <!-- ======= LEFT SIDEBAR ======= -->
  <div class="esprit-left-sidebar-col esprit-sidebar-sticky">
    <div class="ec-card p-3 mb-2" *ngIf="auth.isLoggedIn()">
      <div class="d-flex flex-column align-items-center pb-2 mb-2" style="border-bottom:1px solid #f1f5f9">
        <div class="ec-avatar ec-avatar-xl mb-2 mt-1"
             [ngClass]="avatarCls(auth.getCurrentUser()?.fullName || 'U')">
          {{ auth.getCurrentUser()?.fullName?.charAt(0) }}
        </div>
        <div class="fw-semibold text-center" style="color:#1e293b;font-size:0.9rem">
          {{ auth.getCurrentUser()?.fullName }}
        </div>
        <span style="font-size:0.65rem;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;
                     background:#FFF5F5;color:#ED1C24;padding:2px 8px;border-radius:4px;margin-top:4px">
          {{ auth.getCurrentUser()?.role }}
        </span>
      </div>
    </div>
    <div class="ec-card p-2 mb-2">
      <a class="esprit-nav-item feed-active" routerLink="/home">
        <i class="bi bi-house-fill"></i><span>Home</span></a>
      <a class="esprit-nav-item" routerLink="/feed">
        <i class="bi bi-rss-fill"></i><span>Feed</span></a>
      <a class="esprit-nav-item" routerLink="/profile">
        <i class="bi bi-person-circle"></i><span>Mon Profil</span></a>
      <a class="esprit-nav-item" routerLink="/members">
        <i class="bi bi-people-fill"></i><span>Directory</span></a>
      <a class="esprit-nav-item" routerLink="/mentoring" routerLinkActive="feed-active">
        <i class="bi bi-mortarboard-fill"></i><span>Mentoring</span></a>
      <a class="esprit-nav-item" routerLink="/feed" [queryParams]="{filter: 'JOB_SHARE'}">
        <i class="bi bi-briefcase-fill"></i><span>Jobs</span></a>
      <a class="esprit-nav-item" routerLink="/feed" [queryParams]="{filter: 'ARTICLE'}">
        <i class="bi bi-images"></i><span>Photos</span></a>
      <a class="esprit-nav-item" routerLink="/members">
        <i class="bi bi-people-fill"></i><span>Groups</span></a>
      <a class="esprit-nav-item" href="javascript:void(0)" (click)="openEvents()">
        <i class="bi bi-calendar-event-fill"></i><span>Events</span></a>
      <a class="esprit-nav-item" href="javascript:void(0)" (click)="openResources()" style="cursor:pointer">
        <i class="bi bi-folder-fill"></i><span>Resources</span></a>
      <a class="esprit-nav-item" routerLink="/home">
        <i class="bi bi-info-circle-fill"></i><span>Info & Support</span></a>
    </div>
    <div class="ec-card p-2 mb-2" *ngIf="auth.isLoggedIn()">
      <div style="font-size:0.7rem;color:var(--muted-2);font-weight:700;text-transform:uppercase;padding:6px 12px 4px;letter-spacing:0.08em;">Administration</div>
      <a class="esprit-nav-item" routerLink="/admin/users">
        <i class="bi bi-people-fill"></i><span>Utilisateurs</span></a>
      <a class="esprit-nav-item" routerLink="/admin/stats">
        <i class="bi bi-bar-chart-fill"></i><span>Statistiques</span></a>
      <a class="esprit-nav-item" routerLink="/admin/reports">
        <i class="bi bi-shield-fill"></i><span>Modération</span></a>
    </div>
  </div>

  <!-- ======= CENTER ======= -->
  <div>

    <!-- Profile completion banner -->
    <div class="home-banner mb-3" *ngIf="auth.isLoggedIn()">
      <div class="home-banner-left">
        <div class="home-banner-avatar" [ngClass]="avatarCls(auth.getCurrentUser()?.fullName || 'U')">
          {{ auth.getCurrentUser()?.fullName?.charAt(0) }}
          <span class="home-banner-pct">{{ profilePct }}%</span>
        </div>
        <div>
          <div class="home-banner-complete">
            <span class="home-pct-badge">{{ profilePct }}% complete</span>
          </div>
          <div class="home-banner-greeting">
            {{ greeting }}, {{ firstName }}
          </div>
          <div class="home-banner-progress">
            <div class="home-progress-track">
              <div class="home-progress-fill" [style.width]="profilePct + '%'"></div>
            </div>
          </div>
        </div>
      </div>
      <div class="home-banner-actions">
        <a class="home-banner-action" routerLink="/profile">
          <i class="bi bi-person-fill-gear"></i>
          <div>
            <div class="hba-title">Complete your missing profile information</div>
            <div class="hba-link">UPDATE PROFILE <i class="bi bi-arrow-right-short"></i></div>
          </div>
        </a>
        <div class="home-banner-divider"></div>
        <div class="home-banner-action">
          <i class="bi bi-shield-fill-check" style="color:#7c3aed"></i>
          <div>
            <div class="hba-title">2/2 Badges achieved!</div>
            <div class="hba-link" style="color:#7c3aed">SEE ALL</div>
          </div>
        </div>
        <div class="home-banner-divider"></div>
        <a class="home-banner-action" routerLink="/feed">
          <i class="bi bi-share-fill" style="color:#10b981"></i>
          <div>
            <div class="hba-title">Share something!</div>
            <div class="hba-link" style="color:#10b981">Start sharing</div>
          </div>
        </a>
      </div>
    </div>

    <!-- 2-col grid -->
    <div class="home-grid">

      <!-- LEFT col -->
      <div class="d-flex flex-column gap-3">

        <!-- My Community -->
        <div class="ec-card p-3">
          <div class="d-flex align-items-center justify-content-between mb-1">
            <h6 class="fw-bold mb-0" style="font-size:0.95rem;color:#1e293b">My Community</h6>
            <a routerLink="/feed" class="home-more-link">ALL MEMBERS</a>
          </div>
          <p class="mb-3" style="font-size:0.82rem;color:#64748b;font-weight:600">
            Strengthen Your Network <i class="bi bi-chevron-right" style="font-size:0.7rem"></i>
          </p>

          <!-- Member cards -->
          <div class="home-members-grid">
            <div *ngFor="let m of members.slice(0,3)" class="home-member-card">
              <div class="home-member-avatar" [ngClass]="m.cls" [class.online]="m.online">
                {{ m.name.charAt(0) }}
              </div>
              <div class="home-member-name">{{ m.name.split(' ')[0] }}</div>
              <div class="home-member-role">{{ m.role }}</div>
              <button class="home-msg-btn">
                <i class="bi bi-chat-fill me-1"></i>MESSAGE
              </button>
            </div>
          </div>
        </div>

        <!-- See who's online -->
        <div class="ec-card p-3">
          <div class="d-flex align-items-center gap-2 mb-2">
            <span class="online-indicator"></span>
            <span style="font-size:0.85rem;font-weight:600;color:#1e293b">See who's on the platform</span>
            <span style="font-size:0.75rem;color:#94a3b8">See who's been online lately</span>
          </div>
          <div class="home-online-row">
            <div *ngFor="let u of onlineUsers" class="home-online-item" [title]="u.name">
              <div class="ec-avatar ec-avatar-md" [ngClass]="u.cls" style="position:relative">
                {{ u.name.charAt(0) }}
                <span class="home-online-dot"></span>
              </div>
            </div>
          </div>
        </div>

        <!-- Jobs Board -->
        <div class="ec-card p-3">
          <div class="d-flex align-items-center justify-content-between mb-3">
            <h6 class="fw-bold mb-0" style="font-size:0.95rem;color:#1e293b">Jobs board</h6>
            <a routerLink="/feed" [queryParams]="{type:'JOB_SHARE'}" class="home-more-link">MORE JOBS</a>
          </div>
          <div class="home-jobs-grid">
            <div *ngFor="let j of jobs" class="home-job-card">
              <div class="home-job-logo" [style.background]="j.logoColor">{{ j.logo }}</div>
              <div class="flex-grow-1 min-w-0">
                <div class="home-job-title">{{ j.title }}</div>
                <div class="home-job-company">{{ j.company }}</div>
                <div class="home-job-loc"><i class="bi bi-geo-alt-fill me-1"></i>{{ j.location }}</div>
              </div>
              <span class="home-job-type" [style.background]="j.type==='CDI' ? '#f0fdf4' : '#fffbeb'"
                    [style.color]="j.type==='CDI' ? '#16a34a' : '#d97706'">{{ j.type }}</span>
            </div>
          </div>
        </div>

        <!-- Resources -->
        <div class="ec-card p-3">
          <h6 class="fw-bold mb-3" style="font-size:0.95rem;color:#1e293b">Resources</h6>
          <div class="d-flex flex-column gap-2">
            <div *ngFor="let r of resources" class="home-resource-row">
              <div class="home-resource-icon" [style.background]="r.color + '18'">
                <i class="bi" [ngClass]="r.icon" [style.color]="r.color"></i>
              </div>
              <div class="flex-grow-1 min-w-0">
                <div class="home-resource-title">{{ r.title }}</div>
                <div class="home-resource-cat">{{ r.category }}</div>
              </div>
              <i class="bi bi-chevron-right" style="color:#cbd5e1;font-size:0.8rem;flex-shrink:0"></i>
            </div>
          </div>
        </div>

      </div>

      <!-- RIGHT col -->
      <div class="d-flex flex-column gap-3">

        <!-- Recent feed posts -->
        <div class="ec-card p-3">
          <div class="d-flex align-items-center justify-content-between mb-3">
            <h6 class="fw-bold mb-0" style="font-size:0.95rem;color:#1e293b">Recent feed posts</h6>
            <a routerLink="/feed" class="home-more-link">MORE POSTS</a>
          </div>

          <div *ngIf="loadingPosts" class="text-center py-2">
            <div class="spinner-border spinner-border-sm" style="color:#ED1C24;width:18px;height:18px;border-width:2px"></div>
          </div>

          <div class="d-flex flex-column gap-2">
            <div *ngFor="let p of recentPosts" class="home-post-row">
              <div class="ec-avatar ec-avatar-sm flex-shrink-0" [ngClass]="avatarCls(p.authorName)">
                {{ p.authorName.charAt(0) }}
              </div>
              <div class="flex-grow-1 min-w-0">
                <div class="d-flex align-items-center gap-1 flex-wrap">
                  <span class="fw-semibold" style="font-size:0.82rem;color:#1e293b">{{ p.authorName }}</span>
                </div>
                <p class="home-post-excerpt">
                  {{ p.content.slice(0,120) }}{{ p.content.length > 120 ? '…' : '' }}
                  <a [routerLink]="['/posts', p.id]" class="home-read-more">Read more</a>
                </p>
              </div>
            </div>
          </div>
        </div>

        <!-- Esprit social card -->
        <div class="ec-card p-3">
          <div class="d-flex align-items-center gap-2 mb-3">
            <div style="width:36px;height:36px;background:linear-gradient(135deg,#ED1C24,#C61017);
                        border-radius:10px;display:flex;align-items:center;justify-content:center;
                        color:white;font-size:1rem;flex-shrink:0">
              <i class="bi bi-people-fill"></i>
            </div>
            <div>
              <div class="fw-bold" style="font-size:0.88rem;color:#1e293b">Esprit Connect</div>
              <div style="font-size:0.7rem;color:#94a3b8">La communauté officielle Esprit</div>
            </div>
          </div>
          <div class="home-stat-row mb-2">
            <div class="home-stat-box">
              <div class="home-stat-num">{{ totalPosts }}</div>
              <div class="home-stat-lbl">Publications</div>
            </div>
            <div class="home-stat-box">
              <div class="home-stat-num">10+</div>
              <div class="home-stat-lbl">Membres</div>
            </div>
            <div class="home-stat-box">
              <div class="home-stat-num">{{ onlineUsers.length }}</div>
              <div class="home-stat-lbl">En ligne</div>
            </div>
          </div>
          <a routerLink="/feed"
             class="btn btn-primary w-100 rounded-pill btn-sm fw-semibold" style="font-size:0.82rem">
            <i class="bi bi-rss me-1"></i>Voir le fil d'actualité
          </a>
        </div>

        <!-- Quick links -->
        <div class="ec-card p-3">
          <h6 class="fw-bold mb-2" style="font-size:0.85rem;color:#1e293b">Liens utiles</h6>
          <div class="d-flex flex-column gap-1">
            <a href="https://esprit.tn" target="_blank" class="home-quick-link">
              <i class="bi bi-globe2 me-2" style="color:#ED1C24"></i>esprit.tn
            </a>
            <a href="mailto:contact@esprit.tn" class="home-quick-link">
              <i class="bi bi-envelope-fill me-2" style="color:#3b82f6"></i>contact&#64;esprit.tn
            </a>
            <a href="#" onclick="return false" class="home-quick-link">
              <i class="bi bi-file-earmark-text-fill me-2" style="color:#10b981"></i>Conditions d'utilisation
            </a>
            <a href="#" onclick="return false" class="home-quick-link">
              <i class="bi bi-shield-check me-2" style="color:#7c3aed"></i>Politique de confidentialité
            </a>
          </div>
        </div>

      </div>
    </div>
  </div>

  <!-- ======= RIGHT SIDEBAR ======= -->
  <div class="esprit-right-sidebar-col esprit-sidebar-sticky">
    <div class="ec-card p-3 mb-2">
      <h6 class="fw-bold mb-2" style="font-size:0.85rem;color:#1e293b">
        <i class="bi bi-fire text-warning me-1"></i>Tendances
      </h6>
      <div class="d-flex flex-wrap gap-1">
        <span *ngFor="let t of trendingTags"
              (click)="goFeedTag(t)"
              class="ec-tag" style="cursor:pointer">#{{ t }}</span>
      </div>
    </div>
    <div class="ec-card p-3">
      <h6 class="fw-bold mb-2" style="font-size:0.85rem;color:#1e293b">Nouveaux membres</h6>
      <div class="d-flex flex-column gap-2">
        <div *ngFor="let m of members" class="d-flex align-items-center gap-2">
          <div class="ec-avatar ec-avatar-sm" [ngClass]="m.cls">{{ m.name.charAt(0) }}</div>
          <div class="flex-grow-1 min-w-0">
            <div style="font-size:0.8rem;font-weight:600;color:#1e293b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
              {{ m.name }}
            </div>
            <div style="font-size:0.7rem;color:#94a3b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
              {{ m.role }}
            </div>
          </div>
          <span *ngIf="m.online" class="online-indicator flex-shrink-0"></span>
        </div>
      </div>
    </div>
  </div>

</div>

<style>
/* ===== Banner ===== */
.home-banner {
  background: linear-gradient(135deg,#FFF5F5 0%,#fff 60%,#fdf4ff 100%);
  border: 1px solid #fde8e8; border-radius: 16px; padding: 16px 18px;
  display: flex; align-items: center; justify-content: space-between; gap: 16px;
  flex-wrap: wrap;
}
.home-banner-left { display: flex; align-items: center; gap: 14px; }
.home-banner-avatar {
  width: 60px; height: 60px; border-radius: 50%; font-size: 1.4rem; font-weight: 700;
  display: flex; align-items: center; justify-content: center; color: white;
  position: relative; flex-shrink: 0; border: 3px solid white;
  box-shadow: 0 0 0 3px #ED1C24;
}
.home-banner-pct {
  position: absolute; bottom: -4px; right: -6px;
  background: #ED1C24; color: white; border-radius: 8px; border: 2px solid white;
  font-size: 0.56rem; font-weight: 700; padding: 1px 4px; line-height: 1.3;
}
.home-pct-badge {
  background: #ED1C24; color: white; border-radius: 6px;
  font-size: 0.7rem; font-weight: 700; padding: 2px 8px; display: inline-block;
}
.home-banner-greeting {
  font-size: 1.1rem; font-weight: 700; color: #1e293b; margin-top: 4px;
}
.home-progress-track {
  width: 160px; height: 5px; background: #e2e8f0; border-radius: 4px; margin-top: 6px;
}
.home-progress-fill {
  height: 100%; background: linear-gradient(90deg,#ED1C24,#f97316); border-radius: 4px;
  transition: width 0.6s ease;
}
.home-banner-actions {
  display: flex; align-items: center; gap: 0; flex-wrap: wrap;
}
.home-banner-action {
  display: flex; align-items: center; gap: 10px; padding: 6px 16px;
  text-decoration: none; cursor: pointer;
}
.home-banner-action .bi { font-size: 1.3rem; color: #ED1C24; }
.hba-title { font-size: 0.75rem; color: #475569; line-height: 1.3; max-width: 130px; }
.hba-link { font-size: 0.72rem; color: #ED1C24; font-weight: 700; margin-top: 2px; }
.home-banner-divider { width: 1px; height: 36px; background: #e2e8f0; margin: 0 4px; }

/* ===== Home 2-col grid ===== */
.home-grid {
  display: grid; grid-template-columns: 1fr 1fr; gap: 14px;
}
@media(max-width: 640px) { .home-grid { grid-template-columns: 1fr; } }

/* ===== Member cards ===== */
.home-members-grid {
  display: grid; grid-template-columns: repeat(3,1fr); gap: 10px;
}
.home-member-card {
  display: flex; flex-direction: column; align-items: center; gap: 6px;
  background: #f8fafc; border-radius: 12px; padding: 14px 8px;
  border: 1px solid #f1f5f9; transition: box-shadow 0.15s;
}
.home-member-card:hover { box-shadow: 0 3px 12px rgba(0,0,0,0.08); }
.home-member-avatar {
  width: 52px; height: 52px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  font-size: 1.1rem; font-weight: 700; color: white;
  border: 3px solid white; box-shadow: 0 2px 8px rgba(0,0,0,0.12);
}
.home-member-avatar.online { box-shadow: 0 0 0 2.5px #22c55e; }
.home-member-name { font-size: 0.78rem; font-weight: 700; color: #1e293b; text-align: center; line-height: 1.2; }
.home-member-role { font-size: 0.67rem; color: #94a3b8; text-align: center; line-height: 1.3; min-height: 26px; }
.home-msg-btn {
  background: #ED1C24; color: white; border: none; border-radius: 6px;
  font-size: 0.67rem; font-weight: 700; padding: 5px 10px; cursor: pointer;
  transition: background 0.15s; letter-spacing: 0.02em; width: 100%;
}
.home-msg-btn:hover { background: #C61017; }

/* ===== Online row ===== */
.home-online-row { display: flex; gap: 8px; flex-wrap: wrap; }
.home-online-item .ec-avatar { position: relative; }
.home-online-dot {
  position: absolute; bottom: 0; right: 0;
  width: 10px; height: 10px; background: #22c55e;
  border: 2px solid white; border-radius: 50%; display: block;
}

/* ===== Jobs grid ===== */
.home-jobs-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.home-job-card {
  display: flex; align-items: flex-start; gap: 8px; padding: 10px;
  background: #f8fafc; border-radius: 10px; border: 1px solid #f1f5f9;
  transition: box-shadow 0.15s;
}
.home-job-card:hover { box-shadow: 0 3px 10px rgba(0,0,0,0.08); }
.home-job-logo {
  width: 36px; height: 36px; border-radius: 8px; flex-shrink: 0;
  display: flex; align-items: center; justify-content: center;
  color: white; font-size: 0.7rem; font-weight: 800; letter-spacing: -0.02em;
}
.home-job-title { font-size: 0.75rem; font-weight: 700; color: #ED1C24; line-height: 1.3; }
.home-job-company { font-size: 0.7rem; color: #475569; margin-top: 1px; }
.home-job-loc { font-size: 0.65rem; color: #94a3b8; margin-top: 2px; }
.home-job-type {
  font-size: 0.62rem; font-weight: 700; padding: 2px 6px; border-radius: 4px;
  white-space: nowrap; flex-shrink: 0; align-self: flex-start;
}

/* ===== Resources ===== */
.home-resource-row {
  display: flex; align-items: center; gap: 10px; padding: 8px;
  border-radius: 10px; cursor: pointer; transition: background 0.12s;
}
.home-resource-row:hover { background: #f8fafc; }
.home-resource-icon {
  width: 38px; height: 38px; border-radius: 10px; flex-shrink: 0;
  display: flex; align-items: center; justify-content: center; font-size: 1rem;
}
.home-resource-title { font-size: 0.8rem; font-weight: 600; color: #1e293b; }
.home-resource-cat { font-size: 0.68rem; color: #94a3b8; margin-top: 1px; }

/* ===== Recent posts ===== */
.home-post-row { display: flex; gap: 10px; padding-bottom: 12px; border-bottom: 1px solid #f1f5f9; }
.home-post-row:last-child { border-bottom: none; padding-bottom: 0; }
.home-role-pill {
  font-size: 0.6rem; font-weight: 700; background: #f1f5f9; color: #64748b;
  padding: 1px 6px; border-radius: 4px; text-transform: uppercase;
}
.home-post-excerpt {
  font-size: 0.78rem; color: #475569; line-height: 1.5; margin: 3px 0 0;
}
.home-read-more { color: #ED1C24; font-weight: 600; text-decoration: none; font-size: 0.75rem; }
.home-read-more:hover { text-decoration: underline; }

/* ===== Stats ===== */
.home-stat-row { display: flex; gap: 6px; }
.home-stat-box {
  flex: 1; background: #f8fafc; border-radius: 10px; padding: 10px 6px; text-align: center;
}
.home-stat-num { font-size: 1.1rem; font-weight: 800; color: #ED1C24; }
.home-stat-lbl { font-size: 0.65rem; color: #94a3b8; margin-top: 1px; }

/* ===== Quick links ===== */
.home-quick-link {
  display: flex; align-items: center; font-size: 0.78rem; color: #475569;
  padding: 5px 6px; border-radius: 6px; text-decoration: none; transition: background 0.12s;
}
.home-quick-link:hover { background: #f8fafc; color: #1e293b; }

/* ===== More link ===== */
.home-more-link {
  font-size: 0.7rem; font-weight: 700; color: #ED1C24; text-decoration: none; letter-spacing: 0.04em;
}
.home-more-link:hover { text-decoration: underline; }
</style>
  `
})
export class HomeComponent implements OnInit {
  readonly members  = MEMBERS;
  readonly onlineUsers = ONLINE;
  readonly jobs     = JOBS;
  readonly resources = RESOURCES;

  recentPosts: Post[] = [];
  loadingPosts = false;
  totalPosts = 0;
  trendingTags: string[] = ['esprit', 'java', 'angular', 'stage', 'pfe', 'emploi', 'springboot'];

  constructor(public auth: AuthService, private postSvc: PostService, private router: Router) {}

  ngOnInit(): void {
    this.loadingPosts = true;
    this.postSvc.getFeed(0, 5).subscribe({
      next: res => {
        this.recentPosts = res.content;
        this.totalPosts = res.totalElements ?? res.content.length;
        this.loadingPosts = false;
        this.buildTrending(res.content);
      },
      error: () => { this.loadingPosts = false; }
    });
  }

  private buildTrending(posts: Post[]): void {
    const map: Record<string, number> = {};
    posts.forEach(p => (p.tags || []).forEach(t => { map[t] = (map[t] || 0) + 1; }));
    const computed = Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([t]) => t);
    if (computed.length > 3) this.trendingTags = computed;
  }

  get greeting(): string {
    const h = new Date().getHours();
    if (h < 12) return 'Good Morning';
    if (h < 18) return 'Good Afternoon';
    return 'Good Evening';
  }

  get firstName(): string {
    return this.auth.getCurrentUser()?.fullName?.split(' ')[0] || 'there';
  }

  get profilePct(): number {
    const u = this.auth.getCurrentUser();
    if (!u) return 0;
    let pct = 0;
    if (u.fullName) pct += 34;
    if (u.email)    pct += 33;
    if (u.role)     pct += 23;
    return pct;
  }

  avatarCls(name: string): string {
    return 'av-' + (name || 'U').charAt(0).toLowerCase();
  }

  goFeedTag(tag: string): void {
    this.router.navigate(['/feed']);
  }

  openResources(): void {
    const params = this.buildModuleSessionParams();
    if (!params) return;
    window.location.href = `http://localhost:4203/?${params.toString()}`;
  }

  openEvents(path: string = '/events'): void {
    const params = this.buildModuleSessionParams();
    if (!params) return;
    window.location.href = `http://localhost:4204${path}?${params.toString()}`;
  }

  private buildModuleSessionParams(): URLSearchParams | null {
    const token = this.auth.getToken();
    if (!token) {
      this.router.navigate(['/login']);
      return null;
    }
    const user = this.auth.getCurrentUser();
    const role = user?.role ?? 'STUDENT';
    const email = user?.email ?? '';
    const fullName = user?.fullName ?? '';
    const userId = String(user?.userId ?? '');
    return new URLSearchParams({
      token,
      role,
      email,
      fullName,
      userId,
      user: JSON.stringify({ role, email, fullName, userId })
    });
  }
}

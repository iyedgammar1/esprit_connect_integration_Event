import { Routes } from '@angular/router';
import { authGuard, adminGuard, externalLoginRedirect, externalRegisterRedirect } from './core/guards/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: '/home', pathMatch: 'full' },
  {
    path: 'home',
    loadComponent: () =>
      import('./features/home/home.component').then(m => m.HomeComponent)
  },

  // ===================== FRONT OFFICE =====================
  {
    path: 'feed',
    loadComponent: () =>
      import('./features/feed/feed.component').then(m => m.FeedComponent)
  },
  {
    path: 'posts/:id',
    loadComponent: () =>
      import('./features/posts/post-detail.component').then(m => m.PostDetailComponent)
  },
  {
    path: 'members',
    loadComponent: () =>
      import('./features/members/members.component').then(m => m.MembersComponent)
  },
  {
    path: 'my-posts',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/posts/my-posts.component').then(m => m.MyPostsComponent)
  },
  {
    path: 'bookmarks',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/bookmarks/bookmarks.component').then(m => m.BookmarksComponent)
  },
  {
    path: 'notifications',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/notifications/notifications.component').then(m => m.NotificationsComponent)
  },
  {
    path: 'search',
    loadComponent: () =>
      import('./features/search/search.component').then(m => m.SearchComponent)
  },
  {
    path: 'profile',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/profile/profile.component').then(m => m.ProfileComponent)
  },
  // ===================== MENTORING =====================
  {
    path: 'mentoring',
    canActivate: [authGuard],
    loadChildren: () =>
      import('./features/mentoring/mentoring.module').then(m => m.MentoringModule)
  },

  { path: 'login', canActivate: [externalLoginRedirect], children: [] },
  // SSO callback : reçoit le token JWT depuis le module auth (port 4200)
  {
    path: 'sso',
    loadComponent: () =>
      import('./features/sso/sso-callback.component').then(m => m.SsoCallbackComponent)
  },
  { path: 'register', canActivate: [externalRegisterRedirect], children: [] },

  // ===================== BACK OFFICE (/admin) =====================
  // Note: on retire adminGuard (qui redirigeait au refresh quand le role n'etait
  // pas encore charge depuis le SSO). L'acces reel est protege cote backend par
  // @PreAuthorize("hasRole('ADMIN')") sur les controllers.
  {
    path: 'admin',
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'users', pathMatch: 'full' },
      {
        path: 'reports',
        loadComponent: () =>
          import('./features/admin/admin-reports.component').then(m => m.AdminReportsComponent)
      },
      {
        path: 'stats',
        loadComponent: () =>
          import('./features/admin/engagement-stats.component').then(m => m.EngagementStatsComponent)
      },
      {
        path: 'users',
        loadComponent: () =>
          import('./features/admin/admin-users.component').then(m => m.AdminUsersComponent)
      }
    ]
  },

  {
    path: '**',
    loadComponent: () =>
      import('./features/not-found/not-found.component').then(m => m.NotFoundComponent)
  }
];

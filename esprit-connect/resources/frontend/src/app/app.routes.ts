import { Routes } from '@angular/router';
import { ShellLayoutComponent } from './layout/shell-layout/shell-layout.component';
import { ssoEntryGuard } from './core/guards/sso-entry.guard';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    canActivate: [ssoEntryGuard],
    children: [],
  },
  {
    path: 'user',
    component: ShellLayoutComponent,
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'resources' },
      {
        path: 'resources',
        loadComponent: () => import('./pages/resources/resources.component').then((m) => m.ResourcesComponent),
      },
      {
        path: 'resources/:folderId',
        loadComponent: () =>
          import('./pages/folder-detail/folder-detail.component').then((m) => m.FolderDetailComponent),
      },
    ],
  },
  {
    path: 'admin',
    component: ShellLayoutComponent,
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'resources' },
      {
        path: 'resources',
        loadComponent: () =>
          import('./pages/resources/resources.component').then((m) => m.ResourcesComponent),
      },
      {
        path: 'resources/:folderId',
        loadComponent: () =>
          import('./pages/folder-detail/folder-detail.component').then((m) => m.FolderDetailComponent),
      },
    ],
  },
  { path: '**', canActivate: [ssoEntryGuard], children: [] },
];

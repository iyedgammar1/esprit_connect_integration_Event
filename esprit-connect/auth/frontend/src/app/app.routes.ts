import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';
import { AdminShellComponent } from './admin/admin-shell/admin-shell.component';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./front/home/home.component').then((m) => m.HomeComponent) },
  { path: 'login', loadComponent: () => import('./front/login/login.component').then((m) => m.LoginComponent) },
  {
    path: 'register',
    loadComponent: () => import('./front/register/register.component').then((m) => m.RegisterComponent),
  },
  {
    path: 'verify-email',
    loadComponent: () =>
      import('./front/verify-email/verify-email.component').then((m) => m.VerifyEmailComponent),
  },
  {
    path: 'auth/success',
    loadComponent: () =>
      import('./front/auth-success/auth-success.component').then((m) => m.AuthSuccessComponent),
  },
  {
    path: 'forgot-password',
    loadComponent: () =>
      import('./front/forgot-password/forgot-password.component').then((m) => m.ForgotPasswordComponent),
  },
  {
    path: 'reset-password',
    loadComponent: () =>
      import('./front/reset-password/reset-password.component').then((m) => m.ResetPasswordComponent),
  },
  {
    path: 'profile',
    canActivate: [authGuard],
    loadComponent: () => import('./front/profile/profile.component').then((m) => m.ProfileComponent),
  },
  {
    path: 'profile/edit',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./front/profile-edit/profile-edit.component').then((m) => m.ProfileEditComponent),
  },
  {
    path: 'admin',
    component: AdminShellComponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ADMIN'] },
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./admin/admin-dashboard/admin-dashboard.component').then((m) => m.AdminDashboardComponent),
      },
      {
        path: 'users',
        loadComponent: () => import('./admin/users-list/users-list.component').then((m) => m.UsersListComponent),
      },
      {
        path: 'users/:id',
        loadComponent: () => import('./admin/user-detail/user-detail.component').then((m) => m.UserDetailComponent),
      },
      {
        path: 'registration-requests/:id',
        loadComponent: () => import('./admin/user-detail/user-detail.component').then((m) => m.UserDetailComponent),
        data: { pendingRequest: true },
      },
    ],
  },
  { path: '**', redirectTo: '' },
];

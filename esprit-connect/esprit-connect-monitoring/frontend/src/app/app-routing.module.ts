import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AuthGuard } from './core/guards/auth.guard';

const routes: Routes = [
  { path: '', redirectTo: 'monitoring', pathMatch: 'full' },
  { path: 'login', redirectTo: 'monitoring' },
  {
    path: 'monitoring',
    canActivate: [AuthGuard],
    loadChildren: () => import('./features/monitoring/monitoring.module').then(m => m.MonitoringModule)
  },
  { path: '**', redirectTo: 'monitoring' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes, { scrollPositionRestoration: 'enabled' })],
  exports: [RouterModule]
})
export class AppRoutingModule {}

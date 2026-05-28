import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { MonitoringLayoutComponent } from './layout/monitoring-layout.component';
import { FindMentorComponent } from './pages/find-mentor/find-mentor.component';
import { RelationshipsComponent } from './pages/relationships/relationships.component';
import { SettingsComponent } from './pages/settings/settings.component';
import { MentorDirectoryComponent } from './pages/mentor-directory/mentor-directory.component';
import { MentorDetailComponent } from './pages/mentor-detail/mentor-detail.component';
import { StudentProfileComponent } from './pages/student-profile/student-profile.component';
import { ScheduleInvitationComponent } from './pages/schedule-invitation/schedule-invitation.component';

const routes: Routes = [
  {
    path: '',
    component: MonitoringLayoutComponent,
    children: [
      { path: '', redirectTo: 'find', pathMatch: 'full' },
      { path: 'find', component: FindMentorComponent },
      { path: 'relationships', component: RelationshipsComponent },
      { path: 'settings', component: SettingsComponent },
      { path: 'mentors', component: MentorDirectoryComponent },
      { path: 'mentors/:id', component: MentorDetailComponent },
      { path: 'profile/:id', component: StudentProfileComponent },
      { path: 'schedule/:userId', component: ScheduleInvitationComponent }
    ]
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class MonitoringRoutingModule {}

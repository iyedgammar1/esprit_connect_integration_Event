import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { MentoringRoutingModule } from './mentoring-routing.module';
import { MentoringLayoutComponent } from './layout/mentoring-layout.component';
import { FindMentorComponent } from './pages/find-mentor/find-mentor.component';
import { RelationshipsComponent } from './pages/relationships/relationships.component';
import { SettingsComponent } from './pages/settings/settings.component';
import { MentorDirectoryComponent } from './pages/mentor-directory/mentor-directory.component';
import { MentorDetailComponent } from './pages/mentor-detail/mentor-detail.component';
import { StudentProfileComponent } from './pages/student-profile/student-profile.component';
import { ScheduleInvitationComponent } from './pages/schedule-invitation/schedule-invitation.component';
import { MentorsAreaMapComponent } from './components/mentors-area-map/mentors-area-map.component';
import { AiMentorMatchingCardComponent } from './components/ai-mentor-matching-card/ai-mentor-matching-card.component';
import { VideoCallOverlayComponent } from './components/video-call-overlay/video-call-overlay.component';

@NgModule({
  declarations: [
    MentoringLayoutComponent,
    FindMentorComponent,
    RelationshipsComponent,
    SettingsComponent,
    MentorDirectoryComponent,
    MentorDetailComponent,
    StudentProfileComponent,
    ScheduleInvitationComponent,
    MentorsAreaMapComponent,
    AiMentorMatchingCardComponent,
    VideoCallOverlayComponent
  ],
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    MentoringRoutingModule
  ]
})
export class MentoringModule {}

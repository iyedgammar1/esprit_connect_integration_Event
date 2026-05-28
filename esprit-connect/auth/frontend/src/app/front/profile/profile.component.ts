import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProfileService } from '../../core/services/profile.service';
import { HttpErrorResponse } from '@angular/common/http';
import type { Profile } from '../../core/models/profile.model';

@Component({
  selector: 'app-profile',
  imports: [RouterLink],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.scss',
})
export class ProfileComponent {
  private profileApi = inject(ProfileService);

  profile: Profile | null = null;
  err = '';

  constructor() {
    this.reload();
  }

  reload(): void {
    this.err = '';
    this.profileApi.getCurrent().subscribe({
      next: (p) => (this.profile = p),
      error: (e: HttpErrorResponse) => {
        this.err = e.error?.message ?? e.message;
      },
    });
  }
}

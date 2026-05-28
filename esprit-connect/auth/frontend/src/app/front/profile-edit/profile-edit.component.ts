import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ProfileService } from '../../core/services/profile.service';
import { HttpErrorResponse } from '@angular/common/http';
import type { ProfileVisibility } from '../../core/models/profile.model';

@Component({
  selector: 'app-profile-edit',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './profile-edit.component.html',
  styleUrl: './profile-edit.component.scss',
})
export class ProfileEditComponent {
  private fb = inject(FormBuilder);
  private api = inject(ProfileService);
  private router = inject(Router);

  visibilities: { value: ProfileVisibility; label: string }[] = [
    { value: 'PUBLIC', label: 'Public' },
    { value: 'PRIVATE', label: 'Privé' },
    { value: 'ALUMNI_ONLY', label: 'Alumni uniquement' },
  ];

  err = '';
  loading = false;

  form = this.fb.nonNullable.group({
    firstName: ['', Validators.required],
    lastName: ['', Validators.required],
    promo: [''],
    skills: [''],
    bio: [''],
    avatarUrl: [''],
    visibility: ['PRIVATE' as ProfileVisibility, Validators.required],
    linkedinUrl: [''],
    cvUrl: [''],
  });

  constructor() {
    this.api.getCurrent().subscribe({
      next: (p) => {
        this.form.patchValue({
          firstName: p.firstName,
          lastName: p.lastName,
          promo: p.promo ?? '',
          skills: p.skills ?? '',
          bio: p.bio ?? '',
          avatarUrl: p.avatarUrl ?? '',
          visibility: p.visibility,
          linkedinUrl: p.linkedinUrl ?? '',
          cvUrl: p.cvUrl ?? '',
        });
      },
      error: (e: HttpErrorResponse) => {
        this.err = e.error?.message ?? e.message;
      },
    });
  }

  submit(): void {
    if (this.form.invalid) return;
    this.err = '';
    this.loading = true;
    const v = this.form.getRawValue();
    this.api
      .update({
        firstName: v.firstName,
        lastName: v.lastName,
        promo: v.promo || null,
        skills: v.skills || null,
        bio: v.bio || null,
        avatarUrl: v.avatarUrl || null,
        visibility: v.visibility,
        linkedinUrl: v.linkedinUrl || null,
        cvUrl: v.cvUrl || null,
      })
      .subscribe({
        next: () => {
          this.loading = false;
          this.router.navigate(['/profile']);
        },
        error: (e: HttpErrorResponse) => {
          this.loading = false;
          this.err = e.error?.message ?? e.message;
        },
      });
  }
}

import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import type { UserAdmin } from '../../core/models/user-admin.model';

@Component({
  selector: 'app-auth-success',
  imports: [],
  template: `
    <div style="display:flex;align-items:center;justify-content:center;height:100vh;font-family:sans-serif;">
      <p style="font-size:1.1rem;color:#555;">Connexion LinkedIn en cours…</p>
    </div>
  `,
})
export class AuthSuccessComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private auth = inject(AuthService);
  private http = inject(HttpClient);

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((params) => {
      const token = params.get('token');
      const expiresIn = Number(params.get('expiresIn') ?? '86400000');

      if (!token) {
        this.router.navigate(['/login'], { queryParams: { error: 'no_token' } });
        return;
      }

      // Fetch the authenticated user's profile
      this.http
        .get<UserAdmin>(`${environment.apiUrl}/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        .subscribe({
          next: (user) => {
            this.auth.persistLinkedInSession({ token, expiresIn, user });
            this.router.navigate(['/']);
          },
          error: () => {
            this.router.navigate(['/login'], { queryParams: { error: 'linkedin_session_failed' } });
          },
        });
    });
  }
}

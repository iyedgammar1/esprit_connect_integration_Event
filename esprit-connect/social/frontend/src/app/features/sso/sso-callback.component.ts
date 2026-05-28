import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-sso-callback',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div style="min-height:100vh;display:flex;align-items:center;justify-content:center;background:#f8fafc">
      <div style="text-align:center;color:#64748b;font-family:sans-serif">
        <div style="width:40px;height:40px;border:3px solid #ED1C24;border-top-color:transparent;border-radius:50%;animation:spin 0.8s linear infinite;margin:0 auto 1rem"></div>
        <p>Connexion en cours...</p>
      </div>
    </div>
    <style>@keyframes spin{to{transform:rotate(360deg)}}</style>
  `
})
export class SsoCallbackComponent implements OnInit {
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private auth: AuthService
  ) {}

  ngOnInit(): void {
    const token = this.route.snapshot.queryParamMap.get('token')
      || this.route.snapshot.queryParamMap.get('ssoToken');
    const user = this.route.snapshot.queryParamMap.get('user')
      || this.route.snapshot.queryParamMap.get('ssoUser');
    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') || '/home';

    if (token) {
      let userData: unknown = undefined;
      try {
        userData = user ? JSON.parse(user) : this.decodeTokenPayload(token);
      } catch {
        userData = this.decodeTokenPayload(token);
      }
      this.auth.completeSsoLogin(token, userData);
      this.router.navigateByUrl(returnUrl);
    } else {
      this.router.navigate(['/login']);
    }
  }

  private decodeTokenPayload(token: string): any {
    try {
      return JSON.parse(atob(token.split('.')[1]));
    } catch {
      return null;
    }
  }
}

import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';

const STORAGE_TOKEN = 'esprit_access_token';
const STORAGE_USER = 'esprit_session_user';

function consumeSsoQuery(): void {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  const token = url.searchParams.get('token');
  const role = url.searchParams.get('role');
  const email = url.searchParams.get('email');
  if (!token) return;

  localStorage.setItem(STORAGE_TOKEN, token);
  if (role || email) {
    const normalizedRole = (role ?? 'STUDENT').toUpperCase();
    const fullRole = normalizedRole.startsWith('ROLE_') ? normalizedRole : `ROLE_${normalizedRole}`;
    localStorage.setItem(
      STORAGE_USER,
      JSON.stringify({ email: email ?? '', role: fullRole, displayName: '' }),
    );
  }

  url.searchParams.delete('token');
  url.searchParams.delete('role');
  url.searchParams.delete('email');
  window.history.replaceState({}, '', url.toString());
}

consumeSsoQuery();

bootstrapApplication(AppComponent, appConfig).catch((err) => console.error(err));

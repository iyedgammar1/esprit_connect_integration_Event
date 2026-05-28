import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';

function consumeSsoQuery(): void {
  const url = new URL(window.location.href);
  const token = url.searchParams.get('token') || url.searchParams.get('ssoToken');
  const user = url.searchParams.get('user') || url.searchParams.get('ssoUser');

  if (!token) return;

  localStorage.setItem('event_token', token);
  localStorage.setItem('esp_token', token);
  if (user) {
    localStorage.setItem('event_user', user);
    localStorage.setItem('esp_user', user);
  } else {
    const sessionUser = {
      email: url.searchParams.get('email') || '',
      fullName: url.searchParams.get('fullName') || '',
      role: url.searchParams.get('role') || 'STUDENT',
      userId: Number(url.searchParams.get('userId') || 1)
    };
    localStorage.setItem('event_user', JSON.stringify(sessionUser));
    localStorage.setItem('esp_user', JSON.stringify(sessionUser));
  }

  ['token', 'ssoToken', 'user', 'ssoUser', 'role', 'email', 'fullName', 'userId'].forEach((key) => url.searchParams.delete(key));
  window.history.replaceState({}, '', url.toString());
}

consumeSsoQuery();

bootstrapApplication(AppComponent, appConfig)
  .catch((err) => console.error(err));

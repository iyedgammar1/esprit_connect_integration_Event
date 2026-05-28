import { Injectable } from '@angular/core';
import { HttpEvent, HttpHandler, HttpInterceptor, HttpRequest } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from '../services/auth.service';

@Injectable()
export class CurrentUserInterceptor implements HttpInterceptor {
  constructor(private authService: AuthService) {}

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    if (!this.authService.isLoggedIn()) {
      return next.handle(req);
    }

    const currentUserId = String(this.authService.getCurrentUserId());
    return next.handle(req.clone({ setHeaders: { 'X-USER-ID': currentUserId } }));
  }
}

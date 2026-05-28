import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

export interface Toast { id: number; type: 'success' | 'error' | 'info'; message: string; }

@Injectable({ providedIn: 'root' })
export class ToastService {
  private n = 0;
  readonly toasts$ = new Subject<Toast>();
  success(msg: string) { this.toasts$.next({ id: ++this.n, type: 'success', message: msg }); }
  error(msg: string)   { this.toasts$.next({ id: ++this.n, type: 'error',   message: msg }); }
  info(msg: string)    { this.toasts$.next({ id: ++this.n, type: 'info',    message: msg }); }
}

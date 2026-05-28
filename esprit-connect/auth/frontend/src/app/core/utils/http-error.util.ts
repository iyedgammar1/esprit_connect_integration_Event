import { HttpErrorResponse } from '@angular/common/http';

/** Extracts a user-facing message from Spring Boot / API error responses. */
export function apiErrorMessage(error: HttpErrorResponse, fallback: string): string {
  const body = error.error;
  if (body && typeof body === 'object') {
    const record = body as Record<string, unknown>;
    const candidate = record['detail'] ?? record['message'] ?? record['error'];
    if (typeof candidate === 'string' && candidate.trim()) {
      const msg = candidate.trim();
      if (msg === 'Unauthorized' && error.status === 401) {
        return fallback;
      }
      return msg;
    }
  }
  if (typeof body === 'string' && body.trim()) {
    return body;
  }
  return fallback;
}

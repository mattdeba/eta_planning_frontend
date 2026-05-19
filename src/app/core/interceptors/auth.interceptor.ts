import { HttpErrorResponse, HttpEvent, HttpHandler, HttpInterceptor, HttpRequest } from '@angular/common/http';
import { Injectable, Injector } from '@angular/core';
import { Observable, catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from '../../data/auth.service';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  constructor(private readonly injector: Injector) {}

  intercept(request: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    const auth = this.injector.get(AuthService);
    const authenticatedRequest = this.withAuthHeaders(request, auth);

    return next.handle(authenticatedRequest).pipe(
      catchError((error: HttpErrorResponse) => {
        if (error.status !== 401 || this.isAuthMutation(request.url)) {
          return throwError(() => error);
        }

        return auth.refreshTokens().pipe(
          switchMap(() => next.handle(this.withAuthHeaders(request, auth))),
          catchError((refreshError) => {
            auth.clearSession();
            return throwError(() => refreshError);
          }),
        );
      }),
    );
  }

  private withAuthHeaders(request: HttpRequest<any>, auth: AuthService): HttpRequest<any> {
    let headers = request.headers;
    const accessToken = auth.accessToken;
    const etaId = auth.currentEtaId;

    if (accessToken) {
      headers = headers.set('Authorization', `Bearer ${accessToken}`);
    }

    if (etaId) {
      headers = headers.set('x-current-eta-id', etaId);
    }

    return request.clone({ headers });
  }

  private isAuthMutation(url: string): boolean {
    return /auth\/(login|register|refresh|logout)$/.test(url);
  }
}

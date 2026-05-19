import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, catchError, combineLatest, map, of, shareReplay, switchMap, tap, throwError } from 'rxjs';
import { ApiService } from './api.service';

export type EtaRole = 'owner' | 'admin' | 'employee' | 'material_manager' | 'client_contact';

export interface EtaMembership {
  etaId: string;
  etaName: string | null;
  role: EtaRole;
}

export interface User {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  activeEtaId: string;
  memberships: EtaMembership[];
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  accessTokenExpiresIn: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  etaName: string;
}

const ACCESS_TOKEN_KEY = 'my_eta_planning.access_token';
const REFRESH_TOKEN_KEY = 'my_eta_planning.refresh_token';
const ETA_ID_KEY = 'my_eta_planning.current_eta_id';

@Injectable({ providedIn: 'root' })
export class AuthService {
  public readonly user$ = new BehaviorSubject<User | null>(null);
  public readonly loading$ = new BehaviorSubject<boolean>(true);
  public readonly etaId$ = new BehaviorSubject<string | null>(this.currentEtaId);
  public readonly currentMembership$ = combineLatest([this.user$, this.etaId$]).pipe(
    map(([user, etaId]) => this.findMembership(user, etaId)),
    shareReplay(1),
  );
  public readonly canAdmin$ = this.currentMembership$.pipe(
    map((membership) => ['owner', 'admin', 'material_manager'].includes(membership?.role || '')),
  );
  public readonly canValidate$ = this.currentMembership$.pipe(
    map((membership) => ['owner', 'admin'].includes(membership?.role || '')),
  );

  constructor(private readonly api: ApiService) {}

  get accessToken(): string | null {
    return localStorage.getItem(ACCESS_TOKEN_KEY);
  }

  get refreshToken(): string | null {
    return localStorage.getItem(REFRESH_TOKEN_KEY);
  }

  get currentEtaId(): string | null {
    return localStorage.getItem(ETA_ID_KEY);
  }

  get currentMembership(): EtaMembership | null {
    return this.findMembership(this.user$.value, this.currentEtaId);
  }

  get canAdmin(): boolean {
    return ['owner', 'admin', 'material_manager'].includes(this.currentMembership?.role || '');
  }

  get canValidate(): boolean {
    return ['owner', 'admin'].includes(this.currentMembership?.role || '');
  }

  load(): void {
    this.loading$.next(true);

    if (!this.accessToken && !this.refreshToken) {
      this.clearSession(false);
      this.loading$.next(false);
      return;
    }

    this.loadMe()
      .pipe(
        catchError(() => {
          if (!this.refreshToken) {
            return throwError(() => new Error('No refresh token available.'));
          }
          return this.refreshTokens().pipe(switchMap(() => this.loadMe()));
        }),
      )
      .subscribe({
        next: () => this.loading$.next(false),
        error: () => {
          this.clearSession(false);
          this.loading$.next(false);
        },
      });
  }

  login(email: string, password: string): Observable<User> {
    return this.api.post<AuthResponse>('auth/login', { email, password }).pipe(
      tap((tokens) => this.storeTokens(tokens)),
      switchMap(() => this.loadMe()),
    );
  }

  register(request: RegisterRequest): Observable<User> {
    return this.api.post<AuthResponse>('auth/register', request).pipe(
      tap((tokens) => this.storeTokens(tokens)),
      switchMap(() => this.loadMe()),
    );
  }

  refreshTokens(): Observable<AuthResponse> {
    const refreshToken = this.refreshToken;
    if (!refreshToken) {
      return throwError(() => new Error('No refresh token available.'));
    }

    return this.api.post<AuthResponse>('auth/refresh', { refreshToken }).pipe(tap((tokens) => this.storeTokens(tokens)));
  }

  loadMe(): Observable<User> {
    return this.api.get<User>('auth/me').pipe(
      tap((user) => {
        this.user$.next(user);
        const storedEtaId = this.currentEtaId;
        const etaId =
          (storedEtaId && user.memberships.some((membership) => membership.etaId === storedEtaId) ? storedEtaId : null) ||
          user.activeEtaId ||
          user.memberships[0]?.etaId ||
          null;
        if (etaId) {
          this.selectEta(etaId, false);
        }
      }),
    );
  }

  selectEta(etaId: string, reload = true): void {
    localStorage.setItem(ETA_ID_KEY, etaId);
    this.etaId$.next(etaId);
    if (reload) {
      this.loadMe().subscribe({ error: () => undefined });
    }
  }

  logout(): void {
    const refreshToken = this.refreshToken;

    const request = refreshToken ? this.api.post('auth/logout', { refreshToken }) : of(null);
    request.subscribe({
      next: () => this.clearSession(),
      error: () => this.clearSession(),
    });
  }

  clearSession(emit = true): void {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(ETA_ID_KEY);
    this.etaId$.next(null);
    if (emit) {
      this.user$.next(null);
    }
  }

  private storeTokens(tokens: AuthResponse): void {
    localStorage.setItem(ACCESS_TOKEN_KEY, tokens.accessToken);
    localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
  }

  private findMembership(user: User | null, etaId: string | null): EtaMembership | null {
    if (!user) return null;
    const selectedEtaId = etaId || user.activeEtaId;
    return user.memberships.find((membership) => membership.etaId === selectedEtaId) || user.memberships[0] || null;
  }
}

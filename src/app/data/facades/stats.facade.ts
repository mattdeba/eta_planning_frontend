import { Injectable } from '@angular/core';
import { distinctUntilChanged, map, Observable, shareReplay, Subject } from 'rxjs';
import { MonthStat, WeekStat } from '../eta-planning.models';
import { AuthService } from '../auth.service';
import { StatsStore } from '../stores/stats/stats.store';
import { StatsSearch, StatsState } from '../stores/stats/stats.state';

@Injectable({ providedIn: 'root' })
export class StatsFacade {
  private readonly errorSubject = new Subject<any>();
  public readonly error$ = this.errorSubject.asObservable();

  constructor(
    private readonly statsStore: StatsStore,
    private readonly auth: AuthService,
  ) {}

  public readonly state$: Observable<StatsState> = this.statsStore.state$.pipe(shareReplay(1));
  public readonly weekStats$: Observable<WeekStat[]> = this.select((state) => state.weekStats);
  public readonly monthStats$: Observable<MonthStat[]> = this.select((state) => state.monthStats);
  public readonly loading$: Observable<boolean> = this.select((state) => state.loading);
  public readonly lastSearch$: Observable<StatsSearch | null> = this.select((state) => state.lastSearch);

  loadStats(search: StatsSearch): void {
    if (!this.auth.canAdmin) {
      return;
    }

    this.statsStore.loadStats(search).subscribe({
      error: (err) => this.errorSubject.next(err),
    });
  }

  refreshLast(): void {
    if (!this.auth.canAdmin) {
      return;
    }

    const lastSearch = this.statsStore.state.lastSearch;
    if (lastSearch) {
      this.loadStats(lastSearch);
    }
  }

  private select<T>(selector: (state: StatsState) => T): Observable<T> {
    return this.state$.pipe(map(selector), distinctUntilChanged());
  }
}

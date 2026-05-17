import { Injectable } from '@angular/core';
import { Store } from 'rxjs-observable-store';
import { finalize, forkJoin, map, Observable, tap } from 'rxjs';
import { EtaPlanningService } from '../../eta-planning.service';
import { defaultStatsState, StatsSearch, StatsState } from './stats.state';

@Injectable({ providedIn: 'root' })
export class StatsStore extends Store<StatsState> {
  constructor(private readonly etaPlanning: EtaPlanningService) {
    super(defaultStatsState);
  }

  loadStats(search: StatsSearch): Observable<StatsState> {
    this.setState({ ...this.state, loading: true, lastSearch: search });

    return forkJoin({
      weekStats: this.etaPlanning.statsByWeeks(search.start, search.end, search.employeeIds),
      monthStats: this.etaPlanning.statsByMonths(search.start, search.end, search.employeeIds),
    }).pipe(
      map((stats) => ({
        ...this.state,
        ...stats,
        loading: false,
        lastSearch: search,
      })),
      tap((state) => this.setState(state)),
      finalize(() => this.setState({ ...this.state, loading: false })),
    );
  }
}

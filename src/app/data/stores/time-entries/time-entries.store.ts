import { Injectable } from '@angular/core';
import { Store } from 'rxjs-observable-store';
import { finalize, map, Observable, switchMap, tap } from 'rxjs';
import { EtaPlanningService } from '../../eta-planning.service';
import { TimeEntry, TimeEntrySearch } from '../../eta-planning.models';
import { defaultTimeEntriesState, TimeEntriesState } from './time-entries.state';

@Injectable({ providedIn: 'root' })
export class TimeEntriesStore extends Store<TimeEntriesState> {
  constructor(private readonly etaPlanning: EtaPlanningService) {
    super(defaultTimeEntriesState);
  }

  loadEntries(payload: TimeEntrySearch): Observable<TimeEntry[]> {
    this.setState({ ...this.state, loading: true, lastSearch: payload });

    return this.etaPlanning.searchTimeEntries(payload).pipe(
      tap((entries) =>
        this.setState({
          ...this.state,
          entries: entries || [],
          loading: false,
          lastSearch: payload,
        }),
      ),
      finalize(() => this.setState({ ...this.state, loading: false })),
    );
  }

  createEntry(payload: any): Observable<TimeEntry> {
    return this.refreshAfter(this.etaPlanning.createTimeEntry(payload));
  }

  updateEntry(id: string, payload: any): Observable<TimeEntry> {
    return this.refreshAfter(this.etaPlanning.updateTimeEntry(id, payload));
  }

  deleteEntry(id: string): Observable<TimeEntry> {
    return this.refreshAfter(this.etaPlanning.deleteTimeEntry(id));
  }

  validateEntries(ids: string[]): Observable<{ validated: number }> {
    return this.refreshAfter(this.etaPlanning.validateTimeEntries(ids));
  }

  private refreshAfter<T>(request: Observable<T>): Observable<T> {
    return request.pipe(
      switchMap((result) => this.loadEntries(this.state.lastSearch || {}).pipe(map(() => result))),
    );
  }
}

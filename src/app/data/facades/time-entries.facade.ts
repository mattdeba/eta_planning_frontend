import { Injectable } from '@angular/core';
import { distinctUntilChanged, map, Observable, shareReplay, Subject } from 'rxjs';
import { TimeEntry, TimeEntrySearch } from '../eta-planning.models';
import { TimeEntriesStore } from '../stores/time-entries/time-entries.store';
import { TimeEntriesState } from '../stores/time-entries/time-entries.state';

@Injectable({ providedIn: 'root' })
export class TimeEntriesFacade {
  private readonly errorSubject = new Subject<any>();
  public readonly error$ = this.errorSubject.asObservable();

  constructor(private readonly timeEntriesStore: TimeEntriesStore) {}

  public readonly state$: Observable<TimeEntriesState> = this.timeEntriesStore.state$.pipe(shareReplay(1));
  public readonly entries$: Observable<TimeEntry[]> = this.select((state) => state.entries);
  public readonly loading$: Observable<boolean> = this.select((state) => state.loading);
  public readonly lastSearch$: Observable<TimeEntrySearch | null> = this.select((state) => state.lastSearch);

  public readonly unvalidatedEntries$ = this.entries$.pipe(map((entries) => entries.filter((entry) => !entry.validatedAt)));
  // « Heures sur la periode » : somme des quantites portees par des
  // unites horaires (stockees en heures decimales).
  public readonly totalMinutes$ = this.entries$.pipe(
    map((entries) =>
      entries.reduce(
        (sum, entry) =>
          sum +
          Math.round(
            (entry.quantities || [])
              .filter((item) => item.unit?.isHourUnit)
              .reduce((quantitySum, item) => quantitySum + item.quantity * 60, 0),
          ),
        0,
      ),
    ),
  );
  public readonly totalKm$ = this.entries$.pipe(map((entries) => entries.reduce((sum, entry) => sum + Number(entry.personalKm || 0), 0)));
  public readonly usedMaterialsCount$ = this.entries$.pipe(
    map((entries) => new Set(entries.flatMap((entry) => (entry.materials || []).map((item) => item.materialId))).size),
  );

  loadEntries(payload: TimeEntrySearch): void {
    this.timeEntriesStore.loadEntries(payload).subscribe({
      error: (err) => this.errorSubject.next(err),
    });
  }

  createEntry(payload: any): Observable<TimeEntry> {
    return this.timeEntriesStore.createEntry(payload);
  }

  updateEntry(id: string, payload: any): Observable<TimeEntry> {
    return this.timeEntriesStore.updateEntry(id, payload);
  }

  deleteEntry(id: string): Observable<TimeEntry> {
    return this.timeEntriesStore.deleteEntry(id);
  }

  validateEntries(ids: string[]): Observable<{ validated: number }> {
    return this.timeEntriesStore.validateEntries(ids);
  }

  refreshLast(): void {
    const lastSearch = this.timeEntriesStore.state.lastSearch || {};
    this.loadEntries(lastSearch);
  }

  private select<T>(selector: (state: TimeEntriesState) => T): Observable<T> {
    return this.state$.pipe(map(selector), distinctUntilChanged());
  }
}

import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subject, take, takeUntil } from 'rxjs';
import { MessageService } from 'primeng/api';
import { TimeEntry } from '../../data/eta-planning.models';
import { StatsFacade } from '../../data/facades/stats.facade';
import { TimeEntriesFacade } from '../../data/facades/time-entries.facade';
import { employeeLabel, entryMaterialLabel, entryQuantitiesLabel } from '../../shared/utils/planning-utils';

@Component({
  selector: 'app-validation',
  templateUrl: './validation.component.html',
})
export class ValidationComponent implements OnInit, OnDestroy {
  public readonly unvalidatedEntries$ = this.timeEntries.unvalidatedEntries$;
  public selectedEntries: TimeEntry[] = [];
  private readonly destroy$ = new Subject<void>();

  public readonly employeeLabel = employeeLabel;
  public readonly entryMaterialLabel = entryMaterialLabel;
  public readonly entryQuantitiesLabel = entryQuantitiesLabel;

  constructor(
    private readonly timeEntries: TimeEntriesFacade,
    private readonly stats: StatsFacade,
    private readonly messages: MessageService,
  ) {}

  ngOnInit(): void {
    this.unvalidatedEntries$.pipe(takeUntil(this.destroy$)).subscribe((entries) => {
      this.selectedEntries = this.selectedEntries.filter((selected) => entries.some((entry) => entry.id === selected.id));
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  validateSelected(): void {
    const ids = this.selectedEntries.map((entry) => entry.id);
    if (!ids.length) {
      this.toast('warn', 'Selectionnez au moins une saisie');
      return;
    }

    this.timeEntries.validateEntries(ids).pipe(take(1)).subscribe({
      next: (res) => {
        this.selectedEntries = [];
        this.stats.refreshLast();
        this.toast('success', `${res.validated} saisie(s) validee(s)`);
      },
      error: (err) => this.toastError(err),
    });
  }

  private toast(severity: 'success' | 'info' | 'warn' | 'error', detail: string): void {
    this.messages.add({ severity, summary: 'ETA Planning', detail });
  }

  private toastError(err: any): void {
    this.toast('error', err?.error?.message || err.message || 'Erreur API');
  }
}

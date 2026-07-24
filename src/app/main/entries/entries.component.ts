import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { take } from 'rxjs';
import { MessageService } from 'primeng/api';
import { AuthService } from '../../data/auth.service';
import { TimeEntry, TimeEntrySearch } from '../../data/eta-planning.models';
import { ReferencesFacade } from '../../data/facades/references.facade';
import { StatsFacade } from '../../data/facades/stats.facade';
import { TimeEntriesFacade } from '../../data/facades/time-entries.facade';
import { VALIDATION_OPTIONS } from '../../shared/planning.constants';
import {
  currentMonthPeriod,
  dateToDay,
  employeeLabel,
  entryMaterialLabel,
  entryQuantitiesLabel,
  validationLabel,
  validationSeverity,
} from '../../shared/utils/planning-utils';

@Component({
  selector: 'app-entries',
  templateUrl: './entries.component.html',
})
export class EntriesComponent implements OnInit {
  public readonly filtersForm: FormGroup;
  public readonly entries$ = this.timeEntries.entries$;
  public readonly loading$ = this.timeEntries.loading$;
  public readonly employeeOptions$ = this.references.employeeOptions$;
  public readonly clientOptions$ = this.references.clientOptions$;
  public readonly materialOptions$ = this.references.materialOptions$;
  public readonly activityOptions$ = this.references.activityOptions$;
  public readonly validationOptions = VALIDATION_OPTIONS;
  public entryDialog = false;
  public selectedEntry: TimeEntry | null = null;

  public readonly employeeLabel = employeeLabel;
  public readonly entryMaterialLabel = entryMaterialLabel;
  public readonly entryQuantitiesLabel = entryQuantitiesLabel;
  public readonly validationLabel = validationLabel;
  public readonly validationSeverity = validationSeverity;

  constructor(
    private readonly fb: FormBuilder,
    private readonly references: ReferencesFacade,
    private readonly timeEntries: TimeEntriesFacade,
    private readonly stats: StatsFacade,
    private readonly messages: MessageService,
    public readonly auth: AuthService,
  ) {
    this.filtersForm = this.createFiltersForm();
  }

  ngOnInit(): void {
    const period = currentMonthPeriod();
    this.filtersForm.patchValue({ start: period.start, end: period.end }, { emitEvent: false });
    this.loadEntries();
  }

  loadEntries(): void {
    this.timeEntries.loadEntries(this.buildSearchPayload());
  }

  openEntryDialog(entry?: TimeEntry): void {
    this.selectedEntry = entry || null;
    this.entryDialog = true;
  }

  deleteEntry(entry: TimeEntry): void {
    this.timeEntries.deleteEntry(entry.id).pipe(take(1)).subscribe({
      next: () => {
        this.stats.refreshLast();
        this.toast('success', 'Saisie supprimee');
      },
      error: (err) => this.toastError(err),
    });
  }

  private createFiltersForm(): FormGroup {
    return this.fb.group({
      start: [null],
      end: [null],
      clientIds: [[]],
      employeeIds: [[]],
      materialIds: [[]],
      articleIds: [[]],
      validated: ['all'],
    });
  }

  private buildSearchPayload(): TimeEntrySearch {
    const filters = this.filtersForm.getRawValue();
    const payload: TimeEntrySearch = {
      // Dates « YYYY-MM-DD » : le backend filtre sur le champ `date`,
      // un ISO horodaté local le décalerait d'un jour (comparaison UTC).
      start: dateToDay(filters.start),
      end: dateToDay(filters.end),
    };

    if (filters.clientIds?.length) payload.clientIds = filters.clientIds;
    if (filters.employeeIds?.length) payload.employeeIds = filters.employeeIds;
    if (filters.materialIds?.length) payload.materialIds = filters.materialIds;
    if (filters.articleIds?.length) payload.articleIds = filters.articleIds;
    if (filters.validated === 'validated') payload.isValidated = true;
    if (filters.validated === 'draft') payload.isValidated = false;

    return payload;
  }

  private toast(severity: 'success' | 'info' | 'warn' | 'error', detail: string): void {
    this.messages.add({ severity, summary: 'ETA Planning', detail });
  }

  private toastError(err: any): void {
    this.toast('error', err?.error?.message || err.message || 'Erreur API');
  }
}

import { Component } from '@angular/core';
import { map } from 'rxjs';
import { TimeEntry } from '../../data/eta-planning.models';
import { TimeEntriesFacade } from '../../data/facades/time-entries.facade';
import {
  employeeLabel,
  entryMaterialLabel,
  entryQuantitiesLabel,
  formatMinutes,
  validationLabel,
  validationSeverity,
} from '../../shared/utils/planning-utils';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
})
export class DashboardComponent {
  public readonly latestEntries$ = this.timeEntries.entries$.pipe(map((entries) => entries.slice(0, 8)));
  public readonly totalMinutes$ = this.timeEntries.totalMinutes$;
  public readonly totalKm$ = this.timeEntries.totalKm$;
  public readonly usedMaterialsCount$ = this.timeEntries.usedMaterialsCount$;
  public readonly unvalidatedEntries$ = this.timeEntries.unvalidatedEntries$;
  public readonly lastSearch$ = this.timeEntries.lastSearch$;
  public entryDialog = false;
  public selectedEntry: TimeEntry | null = null;

  public readonly employeeLabel = employeeLabel;
  public readonly entryMaterialLabel = entryMaterialLabel;
  public readonly entryQuantitiesLabel = entryQuantitiesLabel;
  public readonly formatMinutes = formatMinutes;
  public readonly validationLabel = validationLabel;
  public readonly validationSeverity = validationSeverity;

  constructor(private readonly timeEntries: TimeEntriesFacade) {}

  openEntryDialog(entry?: TimeEntry): void {
    this.selectedEntry = entry || null;
    this.entryDialog = true;
  }
}

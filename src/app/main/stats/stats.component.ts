import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { ReferencesFacade } from '../../data/facades/references.facade';
import { StatsFacade } from '../../data/facades/stats.facade';
import { currentMonthPeriod, dateToIso, formatMinutes } from '../../shared/utils/planning-utils';

@Component({
  selector: 'app-stats',
  templateUrl: './stats.component.html',
})
export class StatsComponent implements OnInit {
  public readonly statsFiltersForm: FormGroup;
  public readonly employeeOptions$ = this.references.employeeOptions$;
  public readonly weekStats$ = this.stats.weekStats$;
  public readonly monthStats$ = this.stats.monthStats$;
  public readonly loading$ = this.stats.loading$;
  public readonly formatMinutes = formatMinutes;

  constructor(
    private readonly fb: FormBuilder,
    private readonly references: ReferencesFacade,
    private readonly stats: StatsFacade,
  ) {
    this.statsFiltersForm = this.createStatsFiltersForm();
  }

  ngOnInit(): void {
    const period = currentMonthPeriod();
    this.statsFiltersForm.patchValue({ start: period.start, end: period.end }, { emitEvent: false });
    this.loadStats();
  }

  loadStats(): void {
    const { start, end, employeeIds } = this.statsFiltersForm.getRawValue();
    this.stats.loadStats({
      start: dateToIso(start),
      end: dateToIso(end),
      employeeIds: employeeIds?.length ? employeeIds : undefined,
    });
  }

  private createStatsFiltersForm(): FormGroup {
    return this.fb.group({
      start: [null],
      end: [null],
      employeeIds: [[]],
    });
  }
}

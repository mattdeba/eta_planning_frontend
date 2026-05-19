import { Component, Input, OnDestroy, OnInit, ViewEncapsulation } from '@angular/core';
import { FormControl } from '@angular/forms';
import { NavigationEnd, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { Subject, distinctUntilChanged, filter, map, merge, shareReplay, startWith, takeUntil } from 'rxjs';
import { AuthService, User } from '../data/auth.service';
import { ReferencesFacade } from '../data/facades/references.facade';
import { StatsFacade } from '../data/facades/stats.facade';
import { TimeEntriesFacade } from '../data/facades/time-entries.facade';
import { canAccessView, NAV_ITEMS, SelectOption, VIEW_TITLES, ViewName } from '../shared/planning.constants';
import { currentMonthPeriod, dateToIso } from '../shared/utils/planning-utils';

@Component({
  selector: 'app-main',
  templateUrl: './main.component.html',
  styleUrls: ['./main.component.scss'],
  encapsulation: ViewEncapsulation.None,
})
export class MainComponent implements OnInit, OnDestroy {
  @Input() user!: User;

  public readonly selectedEtaControl = new FormControl<string | null>(null);
  public readonly currentEta$ = this.references.currentEta$;
  public readonly currentMembership$ = this.auth.currentMembership$;
  public readonly canAdmin$ = this.auth.canAdmin$;
  public readonly canValidate$ = this.auth.canValidate$;
  public readonly navItems$ = this.currentMembership$.pipe(
    map((membership) => NAV_ITEMS.filter((item) => canAccessView(item.view, membership?.role))),
    shareReplay(1),
  );
  public readonly activeView$ = this.router.events.pipe(
    filter((event) => event instanceof NavigationEnd),
    startWith(null),
    map(() => this.currentView()),
    shareReplay(1),
  );
  public readonly title$ = this.activeView$.pipe(map((view) => VIEW_TITLES[view]));

  private readonly destroy$ = new Subject<void>();

  constructor(
    private readonly references: ReferencesFacade,
    private readonly timeEntries: TimeEntriesFacade,
    private readonly stats: StatsFacade,
    private readonly messages: MessageService,
    public readonly auth: AuthService,
    private readonly router: Router,
  ) {}

  ngOnInit(): void {
    const etaId = this.auth.currentEtaId || this.user.activeEtaId || this.user.memberships[0]?.etaId || null;
    this.selectedEtaControl.setValue(etaId, { emitEvent: false });

    if (etaId && etaId !== this.auth.currentEtaId) {
      this.auth.selectEta(etaId, false);
    }

    this.loadDefaultData();

    this.selectedEtaControl.valueChanges.pipe(distinctUntilChanged(), takeUntil(this.destroy$)).subscribe((selectedEtaId) => {
      this.changeEta(selectedEtaId);
    });

    merge(this.references.error$, this.timeEntries.error$, this.stats.error$)
      .pipe(takeUntil(this.destroy$))
      .subscribe((err) => this.toastError(err));
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  get etaOptions(): SelectOption[] {
    return (this.user?.memberships || []).map((membership) => ({
      label: membership.etaName || membership.etaId,
      value: membership.etaId,
    }));
  }

  changeEta(etaId: string | null): void {
    if (!etaId || etaId === this.auth.currentEtaId) {
      return;
    }

    this.auth.selectEta(etaId, false);
    this.selectedEtaControl.setValue(etaId, { emitEvent: false });
    this.loadDefaultData();
  }

  private loadDefaultData(): void {
    const period = currentMonthPeriod();

    this.references.loadReferences();
    this.timeEntries.loadEntries({
      start: dateToIso(period.start),
      end: dateToIso(period.end),
    });
    if (this.auth.canAdmin) {
      this.stats.loadStats({
        start: dateToIso(period.start),
        end: dateToIso(period.end),
      });
    }
  }

  private currentView(): ViewName {
    const segment = this.router.url.split('?')[0].replace(/^\/+/, '').split('/')[0] as ViewName;
    return NAV_ITEMS.some((item) => item.view === segment) ? segment : 'dashboard';
  }

  private toastError(err: any): void {
    this.messages.add({
      severity: 'error',
      summary: 'ETA Planning',
      detail: err?.error?.message || err.message || 'Erreur API',
    });
  }
}

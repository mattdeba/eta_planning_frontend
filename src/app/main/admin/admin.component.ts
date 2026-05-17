import { Component } from '@angular/core';
import { combineLatest, take } from 'rxjs';
import { MessageService } from 'primeng/api';
import { ReferencesFacade } from '../../data/facades/references.facade';
import { ADMIN_TABS, AdminType } from '../../shared/planning.constants';
import { articleTypeLabel, formatMinutes, statusSeverity } from '../../shared/utils/planning-utils';

@Component({
  selector: 'app-admin',
  templateUrl: './admin.component.html',
})
export class AdminComponent {
  public readonly adminTabs = ADMIN_TABS;
  public readonly vm$ = combineLatest({
    clients: this.references.clients$,
    employees: this.references.employees$,
    materials: this.references.materials$,
    articles: this.references.articles$,
    units: this.references.units$,
    tariffCategories: this.references.tariffCategories$,
    tariffs: this.references.tariffs$,
  });
  public adminDialog = false;
  public adminType: AdminType = 'clients';
  public adminEdit: any = null;

  public readonly articleTypeLabel = articleTypeLabel;
  public readonly formatMinutes = formatMinutes;
  public readonly statusSeverity = statusSeverity;

  constructor(
    private readonly references: ReferencesFacade,
    private readonly messages: MessageService,
  ) {}

  openAdminDialog(type: AdminType, row?: any): void {
    this.adminType = type;
    this.adminEdit = row || null;
    this.adminDialog = true;
  }

  toggleStaticRow(type: AdminType, row: any): void {
    this.references.toggleStatic(type, row).pipe(take(1)).subscribe({
      next: () => this.toast('success', row.isActive ? 'Element desactive' : 'Element reactive'),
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

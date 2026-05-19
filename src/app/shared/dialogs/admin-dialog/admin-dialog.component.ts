import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormControl, FormGroup } from '@angular/forms';
import { combineLatest, take } from 'rxjs';
import { MessageService } from 'primeng/api';
import { ReferencesFacade } from '../../../data/facades/references.facade';
import { AdminFormFactory } from '../../forms/admin-form.factory';
import {
  ADMIN_TABS,
  ARTICLE_TYPE_OPTIONS,
  AdminType,
  ETA_USER_ROLE_OPTIONS,
  USER_EMPLOYEE_MODE_OPTIONS,
} from '../../planning.constants';
import { markAllControlsDirty } from '../../utils/planning-utils';

@Component({
  selector: 'app-admin-dialog',
  templateUrl: './admin-dialog.component.html',
})
export class AdminDialogComponent implements OnChanges {
  @Input() visible = false;
  @Input() adminType: AdminType = ADMIN_TABS[0].type;
  @Input() adminEdit: any = null;
  @Output() visibleChange = new EventEmitter<boolean>();
  @Output() saved = new EventEmitter<void>();

  public readonly articleTypeOptions = ARTICLE_TYPE_OPTIONS;
  public readonly etaUserRoleOptions = ETA_USER_ROLE_OPTIONS;
  public readonly userEmployeeModeOptions = USER_EMPLOYEE_MODE_OPTIONS;
  public readonly articleOptions$ = this.references.articleOptions$;
  public readonly unitOptions$ = this.references.unitOptions$;
  public readonly categoryOptions$ = this.references.categoryOptions$;
  public readonly employeeOptions$ = this.references.employeeOptions$;
  public readonly adminForm = this.adminFormFactory.create();

  constructor(
    private readonly references: ReferencesFacade,
    private readonly adminFormFactory: AdminFormFactory,
    private readonly messages: MessageService,
  ) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['visible']?.currentValue || changes['adminType'] || changes['adminEdit']) {
      if (this.visible) {
        this.prepareForm();
      }
    }
  }

  adminControl(name: string): FormControl {
    return this.adminFormFactory.control(this.adminForm, name);
  }

  saveAdmin(): void {
    if (this.adminForm.invalid) {
      markAllControlsDirty(this.adminForm);
      this.toast('warn', 'Certains champs obligatoires sont manquants');
      return;
    }

    if (
      this.adminType === 'users' &&
      !this.adminEdit &&
      this.adminControl('employeeMode').value === 'link' &&
      !this.adminControl('employeeId').value
    ) {
      this.toast('warn', 'Selectionnez une fiche employe a lier');
      return;
    }

    const body = this.adminFormFactory.buildPayload(this.adminType, this.adminForm, Boolean(this.adminEdit));
    this.references.saveStatic(this.adminType, this.adminEdit?.id || null, body).pipe(take(1)).subscribe({
      next: () => {
        this.close();
        this.saved.emit();
        this.toast('success', 'Configuration enregistree');
      },
      error: (err) => this.toastError(err),
    });
  }

  close(): void {
    this.visible = false;
    this.visibleChange.emit(false);
  }

  onVisibleChange(visible: boolean): void {
    this.visible = visible;
    this.visibleChange.emit(visible);
  }

  private prepareForm(): void {
    combineLatest([this.references.articles$, this.references.units$, this.references.tariffCategories$])
      .pipe(take(1))
      .subscribe(([articles, units, tariffCategories]) => {
        this.adminFormFactory.reset(
          this.adminForm,
          this.adminType,
          this.adminEdit ? this.adminFormFactory.toFormValue(this.adminType, this.adminEdit) : undefined,
          { articles, units, tariffCategories },
        );
      });
  }

  private toast(severity: 'success' | 'info' | 'warn' | 'error', detail: string): void {
    this.messages.add({ severity, summary: 'ETA Planning', detail });
  }

  private toastError(err: any): void {
    this.toast('error', err?.error?.message || err.message || 'Erreur API');
  }
}

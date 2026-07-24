import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormArray, FormGroup } from '@angular/forms';
import { combineLatest, take } from 'rxjs';
import { MessageService } from 'primeng/api';
import { AuthService } from '../../../data/auth.service';
import { TimeEntry } from '../../../data/eta-planning.models';
import { ReferencesFacade } from '../../../data/facades/references.facade';
import { TimeEntriesFacade } from '../../../data/facades/time-entries.facade';
import { StatsFacade } from '../../../data/facades/stats.facade';
import { TimeEntryFormFactory } from '../../forms/time-entry-form.factory';
import { markAllControlsDirty } from '../../utils/planning-utils';

@Component({
  selector: 'app-time-entry-dialog',
  templateUrl: './time-entry-dialog.component.html',
})
export class TimeEntryDialogComponent implements OnChanges {
  @Input() visible = false;
  @Input() entry: TimeEntry | null = null;
  @Output() visibleChange = new EventEmitter<boolean>();
  @Output() saved = new EventEmitter<void>();

  public readonly employeeOptions$ = this.references.employeeOptions$;
  public readonly clientOptions$ = this.references.clientOptions$;
  public readonly materialOptions$ = this.references.materialOptions$;
  public readonly activityOptions$ = this.references.activityOptions$;
  public readonly consumableOptions$ = this.references.consumableOptions$;
  public readonly tariffOptions$ = this.references.tariffOptions$;
  public readonly entryForm = this.entryFormFactory.create();

  constructor(
    private readonly references: ReferencesFacade,
    private readonly timeEntries: TimeEntriesFacade,
    private readonly stats: StatsFacade,
    private readonly entryFormFactory: TimeEntryFormFactory,
    private readonly messages: MessageService,
    private readonly auth: AuthService,
  ) {
    // Les quantites a saisir dependent des unites de l'article choisi.
    this.entryForm
      .get('articleId')
      ?.valueChanges.subscribe(() => this.rebuildQuantities());
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['visible']?.currentValue) {
      this.prepareForm();
    }
  }

  get materialsArray(): FormArray {
    return this.entryForm.get('materials') as FormArray;
  }

  get quantitiesArray(): FormArray {
    return this.entryForm.get('quantities') as FormArray;
  }

  get consumablesArray(): FormArray {
    return this.entryForm.get('consumables') as FormArray;
  }

  addMaterialRow(): void {
    this.materialsArray.push(this.entryFormFactory.createMaterialGroup());
  }

  removeMaterialRow(index: number): void {
    this.materialsArray.removeAt(index);
  }

  addConsumableRow(): void {
    this.references.articles$.pipe(take(1)).subscribe((articles) => {
      const consumableArticle = articles.find((article) => article.type === 'consumable' && article.isActive);
      this.consumablesArray.push(
        this.entryFormFactory.createConsumableGroup({
          materialId: null,
          articleId: consumableArticle?.id || null,
          tariffId: null,
          quantity: 1,
          meterStart: null,
          meterEnd: null,
        }),
      );
    });
  }

  removeConsumableRow(index: number): void {
    this.consumablesArray.removeAt(index);
  }

  saveEntry(): void {
    if (this.entryForm.invalid) {
      markAllControlsDirty(this.entryForm);
      this.toast('warn', 'Certains champs obligatoires sont manquants');
      return;
    }

    const payload = this.entryFormFactory.buildPayload(this.entryForm);

    // Au moins une quantite est attendue quand l'article a des unites.
    if (this.quantitiesArray.length > 0 && payload.quantities.length === 0) {
      this.toast('warn', 'Saisissez au moins une quantite');
      return;
    }

    const request = this.entry
      ? this.timeEntries.updateEntry(this.entry.id, payload)
      : this.timeEntries.createEntry(payload);

    request.pipe(take(1)).subscribe({
      next: () => {
        this.close();
        this.stats.refreshLast();
        this.saved.emit();
        this.toast('success', 'Saisie enregistree');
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
    this.entryFormFactory.reset(this.entryForm, this.entry ? this.entryFormFactory.toFormValue(this.entry) : undefined);
    combineLatest([this.references.employees$, this.references.articles$, this.auth.currentMembership$])
      .pipe(take(1))
      .subscribe(([employees, articles, membership]) => {
        this.entryFormFactory.applyDefaults(this.entryForm, employees, articles);
        this.rebuildQuantities();
        const employeeControl = this.entryForm.get('employeeId');

        if (membership?.role === 'employee') {
          const currentEmployee = employees.find((employee) => employee.userId === this.auth.user$.value?.id) || employees[0];
          employeeControl?.setValue(currentEmployee?.id || null, { emitEvent: false });
          employeeControl?.disable({ emitEvent: false });
        } else {
          employeeControl?.enable({ emitEvent: false });
        }
      });
  }

  /**
   * Reconstruit les lignes de quantites a partir des unites de
   * l'article selectionne (pre-remplies avec les quantites de la
   * saisie en cours d'edition le cas echeant).
   */
  private rebuildQuantities(): void {
    const articleId = this.entryForm.get('articleId')?.value;
    this.references.articles$.pipe(take(1)).subscribe((articles) => {
      const article = articles.find((item) => item.id === articleId) || null;
      this.entryForm.setControl(
        'quantities',
        this.entryFormFactory.createQuantitiesArray(article, this.entry?.quantities),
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

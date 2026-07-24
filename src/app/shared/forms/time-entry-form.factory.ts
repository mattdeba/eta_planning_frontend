import { Injectable } from '@angular/core';
import { AbstractControl, FormArray, FormBuilder, FormGroup, ValidationErrors, Validators } from '@angular/forms';
import { Article, Employee, TimeEntry, TimeEntryQuantity, Unit } from '../../data/eta-planning.models';
import {
  cleanPayload,
  dateToDay,
  formatHoursAsDuration,
  optionalNumber,
  optionalText,
  parseDurationMinutes,
} from '../utils/planning-utils';

/** Saisie heures/minutes (« 7h30 ») pour les unites horaires ; vide autorise. */
function hourInputValidator(control: AbstractControl): ValidationErrors | null {
  const value = String(control.value ?? '').trim();
  if (!value) {
    return null;
  }
  return parseDurationMinutes(value) === null ? { invalidDuration: true } : null;
}

/** Nombre decimal positif pour les autres unites ; vide autorise. */
function decimalInputValidator(control: AbstractControl): ValidationErrors | null {
  const value = control.value;
  if (value === null || value === undefined || value === '') {
    return null;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? null : { invalidNumber: true };
}

@Injectable({ providedIn: 'root' })
export class TimeEntryFormFactory {
  constructor(private readonly fb: FormBuilder) {}

  create(value?: any): FormGroup {
    const defaults = value || this.emptyValue();

    return this.fb.group({
      clientId: [defaults.clientId],
      employeeId: [defaults.employeeId, Validators.required],
      articleId: [defaults.articleId, Validators.required],
      date: [defaults.date, Validators.required],
      comment: [defaults.comment],
      personalKm: [defaults.personalKm],
      personalAmount: [defaults.personalAmount],
      halfDay: [defaults.halfDay],
      materials: this.fb.array((defaults.materials || []).map((row: any) => this.createMaterialGroup(row))),
      quantities: this.fb.array([]),
      consumables: this.fb.array((defaults.consumables || []).map((row: any) => this.createConsumableGroup(row))),
    });
  }

  reset(form: FormGroup, value?: any): void {
    const defaults = value || this.emptyValue();

    form.reset(
      {
        clientId: defaults.clientId,
        employeeId: defaults.employeeId,
        articleId: defaults.articleId,
        date: defaults.date,
        comment: defaults.comment,
        personalKm: defaults.personalKm,
        personalAmount: defaults.personalAmount,
        halfDay: defaults.halfDay,
      },
      { emitEvent: false },
    );

    form.setControl('materials', this.fb.array((defaults.materials || []).map((row: any) => this.createMaterialGroup(row))));
    form.setControl('quantities', this.fb.array([]));
    form.setControl('consumables', this.fb.array((defaults.consumables || []).map((row: any) => this.createConsumableGroup(row))));
    form.markAsPristine();
    form.markAsUntouched();
  }

  createMaterialGroup(value?: any): FormGroup {
    return this.fb.group({
      materialId: [value?.materialId || null],
      meterStart: [value?.meterStart ?? null],
      meterEnd: [value?.meterEnd ?? null],
    });
  }

  /**
   * Une ligne de saisie par unite : `input` est un texte « 7h30 » pour
   * les unites horaires, un nombre decimal sinon. Les controles
   * `unitId`/`unitLabel`/`unitCode`/`isHourUnit` portent les metadonnees
   * affichees par le template.
   */
  createQuantityGroup(unit: Unit, value?: { input: string | number | null }): FormGroup {
    return this.fb.group({
      unitId: [unit.id],
      unitLabel: [unit.label],
      unitCode: [unit.code],
      isHourUnit: [unit.isHourUnit],
      input: [value?.input ?? null, unit.isHourUnit ? [hourInputValidator] : [decimalInputValidator]],
    });
  }

  /**
   * Construit le FormArray des quantites pour un article : une ligne par
   * unite associee, pre-remplie a partir des quantites existantes
   * (edition) le cas echeant.
   */
  createQuantitiesArray(article: Article | null | undefined, quantities?: TimeEntryQuantity[]): FormArray {
    const byUnitId = new Map((quantities || []).map((item) => [item.unitId, item]));

    return this.fb.array(
      (article?.units || []).map((unit) => {
        const existing = byUnitId.get(unit.id);
        const input =
          existing == null
            ? null
            : unit.isHourUnit
              ? formatHoursAsDuration(existing.quantity)
              : existing.quantity;
        return this.createQuantityGroup(unit, { input });
      }),
    );
  }

  createConsumableGroup(value?: any): FormGroup {
    return this.fb.group({
      materialId: [value?.materialId || null],
      articleId: [value?.articleId || null],
      tariffId: [value?.tariffId || null],
      quantity: [value?.quantity ?? 1],
      meterStart: [value?.meterStart ?? null],
      meterEnd: [value?.meterEnd ?? null],
    });
  }

  applyDefaults(form: FormGroup, employees: Employee[], articles: Article[]): void {
    const employeeId = form.get('employeeId');
    const articleId = form.get('articleId');

    if (!employeeId?.value) {
      employeeId?.setValue(employees.find((employee) => employee.isActive)?.id || null);
    }

    if (!articleId?.value) {
      articleId?.setValue(
        articles.find((article) => article.isActive && article.type === 'billable')?.id ||
          articles.find((article) => article.isActive)?.id ||
          null,
      );
    }
  }

  toFormValue(entry: TimeEntry): any {
    return {
      clientId: entry.clientId,
      employeeId: entry.employeeId,
      articleId: entry.articleId,
      date: entry.date ? new Date(entry.date) : new Date(),
      comment: entry.comment || '',
      personalKm: entry.personalKm || 0,
      personalAmount: entry.personalAmount || 0,
      halfDay: entry.halfDay,
      materials: (entry.materials || []).map((item) => ({
        materialId: item.materialId,
        meterStart: item.meterStart,
        meterEnd: item.meterEnd,
      })),
      consumables: (entry.consumables || []).map((item) => ({
        materialId: item.materialId,
        articleId: item.articleId,
        tariffId: item.tariffId,
        quantity: item.quantity,
        meterStart: item.meterStart,
        meterEnd: item.meterEnd,
      })),
    };
  }

  buildPayload(form: FormGroup): any {
    const value = form.getRawValue();

    return cleanPayload({
      clientId: value.clientId || null,
      employeeId: value.employeeId,
      articleId: value.articleId,
      date: dateToDay(value.date),
      comment: optionalText(value.comment),
      personalKm: Number(value.personalKm || 0),
      personalAmount: Number(value.personalAmount || 0),
      halfDay: Boolean(value.halfDay),
      materials: (value.materials || [])
        .filter((row: any) => row.materialId)
        .map((row: any) => ({
          materialId: row.materialId,
          meterStart: optionalNumber(row.meterStart),
          meterEnd: optionalNumber(row.meterEnd),
        })),
      quantities: (value.quantities || [])
        .map((row: any) => {
          const raw = row.input;
          if (raw === null || raw === undefined || String(raw).trim() === '') {
            return null;
          }
          // Les unites horaires sont envoyees en heures decimales.
          const quantity = row.isHourUnit ? (parseDurationMinutes(String(raw)) ?? 0) / 60 : Number(raw);
          if (!Number.isFinite(quantity) || quantity <= 0) {
            return null;
          }
          return { unitId: row.unitId, quantity };
        })
        .filter((row: any) => row !== null),
      consumables: (value.consumables || [])
        .filter((row: any) => row.articleId && row.quantity !== null && row.quantity !== undefined)
        .map((row: any) => ({
          materialId: row.materialId || null,
          articleId: row.articleId,
          tariffId: row.tariffId || null,
          quantity: Number(row.quantity),
          meterStart: optionalNumber(row.meterStart),
          meterEnd: optionalNumber(row.meterEnd),
        })),
    });
  }

  private emptyValue(): any {
    return {
      clientId: null,
      employeeId: null,
      articleId: null,
      date: new Date(),
      comment: '',
      personalKm: 0,
      personalAmount: 0,
      halfDay: false,
      materials: [],
      consumables: [],
    };
  }
}

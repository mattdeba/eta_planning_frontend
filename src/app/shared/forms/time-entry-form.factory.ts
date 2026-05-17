import { Injectable } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Article, Employee, TimeEntry } from '../../data/eta-planning.models';
import { cleanPayload, dateToIso, optionalNumber, optionalText } from '../utils/planning-utils';

@Injectable({ providedIn: 'root' })
export class TimeEntryFormFactory {
  constructor(private readonly fb: FormBuilder) {}

  create(value?: any): FormGroup {
    const defaults = value || this.emptyValue();

    return this.fb.group({
      clientId: [defaults.clientId],
      employeeId: [defaults.employeeId, Validators.required],
      articleId: [defaults.articleId, Validators.required],
      startAt: [defaults.startAt, Validators.required],
      endAt: [defaults.endAt, Validators.required],
      durationMinutes: [defaults.durationMinutes],
      employeeMinutes: [defaults.employeeMinutes],
      comment: [defaults.comment],
      personalKm: [defaults.personalKm],
      personalAmount: [defaults.personalAmount],
      halfDay: [defaults.halfDay],
      materials: this.fb.array((defaults.materials || []).map((row: any) => this.createMaterialGroup(row))),
      quantities: this.fb.array((defaults.quantities || []).map((row: any) => this.createQuantityGroup(row))),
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
        startAt: defaults.startAt,
        endAt: defaults.endAt,
        durationMinutes: defaults.durationMinutes,
        employeeMinutes: defaults.employeeMinutes,
        comment: defaults.comment,
        personalKm: defaults.personalKm,
        personalAmount: defaults.personalAmount,
        halfDay: defaults.halfDay,
      },
      { emitEvent: false },
    );

    form.setControl('materials', this.fb.array((defaults.materials || []).map((row: any) => this.createMaterialGroup(row))));
    form.setControl('quantities', this.fb.array((defaults.quantities || []).map((row: any) => this.createQuantityGroup(row))));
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

  createQuantityGroup(value?: any): FormGroup {
    return this.fb.group({
      tariffId: [value?.tariffId || null],
      quantity: [value?.quantity ?? 1],
    });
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
      startAt: new Date(entry.startAt),
      endAt: new Date(entry.endAt),
      durationMinutes: entry.durationMinutes,
      employeeMinutes: entry.employeeMinutes,
      comment: entry.comment || '',
      personalKm: entry.personalKm || 0,
      personalAmount: entry.personalAmount || 0,
      halfDay: entry.halfDay,
      materials: (entry.materials || []).map((item) => ({
        materialId: item.materialId,
        meterStart: item.meterStart,
        meterEnd: item.meterEnd,
      })),
      quantities: (entry.quantities || []).map((item) => ({
        tariffId: item.tariffId,
        quantity: item.quantity,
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
      startAt: dateToIso(value.startAt),
      endAt: dateToIso(value.endAt),
      durationMinutes: optionalNumber(value.durationMinutes),
      employeeMinutes: optionalNumber(value.employeeMinutes),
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
        .filter((row: any) => row.tariffId && row.quantity !== null && row.quantity !== undefined)
        .map((row: any) => ({
          tariffId: row.tariffId,
          quantity: Number(row.quantity),
        })),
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
    const startAt = new Date();
    startAt.setMinutes(0, 0, 0);
    const endAt = new Date(startAt.getTime() + 60 * 60 * 1000);

    return {
      clientId: null,
      employeeId: null,
      articleId: null,
      startAt,
      endAt,
      durationMinutes: null,
      employeeMinutes: null,
      comment: '',
      personalKm: 0,
      personalAmount: 0,
      halfDay: false,
      materials: [],
      quantities: [],
      consumables: [],
    };
  }
}

import { AbstractControl, FormArray, FormGroup } from '@angular/forms';
import { ARTICLE_TYPE_OPTIONS } from '../planning.constants';
import { ArticleType, Employee, TimeEntry } from '../../data/eta-planning.models';

export interface PeriodRange {
  start: Date;
  end: Date;
}

export function currentMonthPeriod(): PeriodRange {
  const now = new Date();
  return {
    start: new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0),
    end: new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999),
  };
}

export function markAllControlsDirty(control: AbstractControl): void {
  control.markAsDirty();
  control.markAsTouched();

  if (control instanceof FormGroup) {
    Object.values(control.controls).forEach((child) => markAllControlsDirty(child));
  }

  if (control instanceof FormArray) {
    control.controls.forEach((child) => markAllControlsDirty(child));
  }
}

export function dateToIso(value: Date | string | null | undefined): string {
  if (!value) {
    return new Date().toISOString();
  }

  return new Date(value).toISOString();
}

export function optionalText(value: any): string | null {
  const normalized = String(value ?? '').trim();
  return normalized ? normalized : null;
}

export function optionalNumber(value: any): number | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  return Number(value);
}

export function cleanPayload<T extends Record<string, any>>(payload: T): T {
  Object.keys(payload).forEach((key) => {
    if (payload[key] === undefined) {
      delete payload[key];
    }
  });
  return payload;
}

export function formatMinutes(minutes?: number | null): string {
  const value = Number(minutes || 0);
  const hours = Math.floor(value / 60);
  const mins = value % 60;
  return `${hours}h${String(mins).padStart(2, '0')}`;
}

export function employeeLabel(employee?: Employee | null): string {
  if (!employee) return '-';
  return `${employee.firstName} ${employee.lastName}`;
}

export function entryMaterialLabel(entry: TimeEntry): string {
  const names = (entry.materials || []).map((item) => item.material?.name).filter(Boolean);
  return names.length ? names.join(', ') : '-';
}

export function articleTypeLabel(type: ArticleType | string | null | undefined): string {
  return ARTICLE_TYPE_OPTIONS.find((option) => option.value === type)?.label || '-';
}

export function statusSeverity(active: boolean): 'success' | 'danger' {
  return active ? 'success' : 'danger';
}

export function validationSeverity(entry: TimeEntry): 'success' | 'warning' {
  return entry.validatedAt ? 'success' : 'warning';
}

export function validationLabel(entry: TimeEntry): string {
  return entry.validatedAt ? 'Validee' : 'A valider';
}

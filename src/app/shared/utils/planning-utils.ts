import { AbstractControl, FormArray, FormGroup } from '@angular/forms';
import { ARTICLE_TYPE_OPTIONS } from '../planning.constants';
import { ArticleType, Employee, TimeEntry, TimeEntryQuantity } from '../../data/eta-planning.models';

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

/** « 2026-07-19 » — format `date` attendu par l'API (saisies de temps). */
export function dateToDay(value: Date | string | null | undefined): string {
  const date = value ? new Date(value) : new Date();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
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

/**
 * Parse une duree « 7h30 » (heures/minutes) en minutes totales.
 * Accepte « 7 », « 7h », « 7h5 », « 7h30 » (insensible a la casse,
 * espaces ignores). Retourne `null` si le format est invalide ou si
 * les minutes sont >= 60.
 */
export function parseDurationMinutes(text: string): number | null {
  const parts = String(text ?? '').trim().toLowerCase().split('h');
  if (parts.length > 2) {
    return null;
  }
  const hours = Number(parts[0].trim());
  if (!Number.isInteger(hours)) {
    return null;
  }
  if (parts.length === 1) {
    return hours * 60;
  }
  const minutesPart = parts[1].trim();
  if (minutesPart === '') {
    return hours * 60;
  }
  if (minutesPart.length > 2) {
    return null;
  }
  const minutes = Number(minutesPart);
  if (!Number.isInteger(minutes) || minutes >= 60) {
    return null;
  }
  return hours * 60 + minutes;
}

/** « 7h30 » a partir d'heures decimales (format de saisie des unites horaires). */
export function formatHoursAsDuration(decimalHours: number): string {
  return formatMinutes(Math.round(decimalHours * 60));
}

/** Quantites ordonnees pour l'affichage : unites horaires d'abord. */
export function sortedQuantities(entry: TimeEntry): TimeEntryQuantity[] {
  const quantities = entry.quantities || [];
  return [
    ...quantities.filter((item) => item.unit?.isHourUnit),
    ...quantities.filter((item) => !item.unit?.isHourUnit),
  ];
}

/** « 7h30 » pour une unite horaire, sinon valeur decimale + code (« 12,5 KM »). */
export function formatQuantity(item: TimeEntryQuantity): string {
  if (item.unit?.isHourUnit) {
    return formatHoursAsDuration(item.quantity);
  }
  const value = Number(item.quantity || 0).toLocaleString('fr-FR', { maximumFractionDigits: 3 });
  return item.unit?.code ? `${value} ${item.unit.code}` : value;
}

/** Libelle d'affichage des quantites d'une saisie (« 7h30 • 12,5 KM »). */
export function entryQuantitiesLabel(entry: TimeEntry): string {
  const quantities = sortedQuantities(entry);
  return quantities.length ? quantities.map(formatQuantity).join(' • ') : '-';
}

/** Total en minutes des quantites portees par des unites horaires. */
export function entryHourMinutes(entry: TimeEntry): number {
  return Math.round(
    (entry.quantities || [])
      .filter((item) => item.unit?.isHourUnit)
      .reduce((sum, item) => sum + item.quantity * 60, 0),
  );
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

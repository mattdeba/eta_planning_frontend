import { Injectable } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { AdminType } from '../planning.constants';
import { Article, TariffCategory, Unit } from '../../data/eta-planning.models';
import { cleanPayload, optionalNumber, optionalText } from '../utils/planning-utils';

@Injectable({ providedIn: 'root' })
export class AdminFormFactory {
  constructor(private readonly fb: FormBuilder) {}

  create(): FormGroup {
    return this.fb.group({
      userId: [''],
      code: [''],
      displayName: [''],
      firstName: [''],
      lastName: [''],
      name: [''],
      label: [''],
      contactName: [''],
      email: [''],
      password: [''],
      phone: [''],
      notes: [''],
      role: ['employee'],
      employeeMode: ['create'],
      employeeId: [null],
      dailyMinutes: [420],
      registrationNumber: [''],
      analyticCode: [''],
      type: ['billable'],
      articleId: [null],
      unitId: [null],
      unitIds: [[]],
      categoryId: [null],
      unitPrice: [null],
      validFrom: [''],
      validTo: [''],
      isHourUnit: [false],
      isActive: [true],
    });
  }

  reset(
    form: FormGroup,
    type: AdminType,
    value: any | undefined,
    references: { articles: Article[]; units: Unit[]; tariffCategories: TariffCategory[] },
  ): void {
    const defaults = value || this.emptyValue(type, references);

    form.clearValidators();
    Object.values(form.controls).forEach((control) => {
      control.clearValidators();
      control.setErrors(null);
    });

    form.reset(
      {
        userId: defaults.userId ?? '',
        code: defaults.code ?? '',
        displayName: defaults.displayName ?? '',
        firstName: defaults.firstName ?? '',
        lastName: defaults.lastName ?? '',
        name: defaults.name ?? '',
        label: defaults.label ?? '',
        contactName: defaults.contactName ?? '',
        email: defaults.email ?? '',
        password: '',
        phone: defaults.phone ?? '',
        notes: defaults.notes ?? '',
        role: defaults.role ?? 'employee',
        employeeMode: defaults.employeeMode ?? 'create',
        employeeId: defaults.employeeId ?? null,
        dailyMinutes: defaults.dailyMinutes ?? 420,
        registrationNumber: defaults.registrationNumber ?? '',
        analyticCode: defaults.analyticCode ?? '',
        type: defaults.type ?? 'billable',
        articleId: defaults.articleId ?? null,
        unitId: defaults.unitId ?? null,
        unitIds: defaults.unitIds ?? [],
        categoryId: defaults.categoryId ?? null,
        unitPrice: defaults.unitPrice ?? null,
        validFrom: defaults.validFrom ?? '',
        validTo: defaults.validTo ?? '',
        isHourUnit: defaults.isHourUnit ?? false,
        isActive: defaults.isActive ?? true,
      },
      { emitEvent: false },
    );

    const validatorsByType: Record<AdminType, Record<string, any[]>> = {
      clients: {
        displayName: [Validators.required],
      },
      employees: {
        firstName: [Validators.required],
        lastName: [Validators.required],
        dailyMinutes: [Validators.required, Validators.min(1), Validators.max(1440)],
      },
      users: {
        email: [Validators.required, Validators.email],
        password: value ? [] : [Validators.required, Validators.minLength(8)],
        firstName: [Validators.required],
        lastName: [Validators.required],
        role: [Validators.required],
        employeeMode: [Validators.required],
      },
      materials: {
        name: [Validators.required],
      },
      articles: {
        code: [Validators.required],
        name: [Validators.required],
        type: [Validators.required],
      },
      units: {
        code: [Validators.required],
        label: [Validators.required],
      },
      tariffCategories: {
        name: [Validators.required],
      },
      tariffs: {
        articleId: [Validators.required],
        unitId: [Validators.required],
        label: [Validators.required],
        unitPrice: [Validators.required],
      },
    };

    Object.entries(validatorsByType[type]).forEach(([controlName, validators]) => {
      const control = form.get(controlName);
      control?.setValidators(validators);
      control?.updateValueAndValidity({ emitEvent: false });
    });

    form.updateValueAndValidity({ emitEvent: false });
    form.markAsPristine();
    form.markAsUntouched();
  }

  control(form: FormGroup, name: string): FormControl {
    const control = form.get(name);
    if (!control) {
      throw new Error(`Admin form control not found: ${name}`);
    }
    return control as FormControl;
  }

  toFormValue(type: AdminType, row: any): any {
    const form = { ...row };
    if (type === 'tariffs') {
      form.articleId = row.articleId || row.article?.id || null;
      form.unitId = row.unitId || row.unit?.id || null;
      form.categoryId = row.categoryId || row.category?.id || null;
      form.validFrom = row.validFrom || '';
      form.validTo = row.validTo || '';
    }
    if (type === 'articles') {
      form.unitIds = (row.units || []).map((unit: Unit) => unit.id);
    }
    if (type === 'users') {
      form.employeeId = row.employee?.id || null;
      form.employeeMode = row.employee?.id ? 'link' : 'create';
    }
    return form;
  }

  buildPayload(type: AdminType, form: FormGroup, isEdit = false): any {
    const value = form.getRawValue();
    const byType: Record<AdminType, any> = {
      clients: {
        code: optionalText(value.code),
        displayName: value.displayName,
        contactName: optionalText(value.contactName),
        email: optionalText(value.email),
        phone: optionalText(value.phone),
        notes: optionalText(value.notes),
        isActive: Boolean(value.isActive),
      },
      employees: {
        userId: optionalText(value.userId),
        code: optionalText(value.code),
        firstName: value.firstName,
        lastName: value.lastName,
        email: optionalText(value.email),
        phone: optionalText(value.phone),
        dailyMinutes: Number(value.dailyMinutes || 420),
        isActive: Boolean(value.isActive),
      },
      users: isEdit
        ? {
            firstName: optionalText(value.firstName),
            lastName: optionalText(value.lastName),
            role: ['admin', 'employee'].includes(value.role) ? value.role : undefined,
            employeeId: value.employeeId || null,
            isActive: Boolean(value.isActive),
          }
        : {
            email: optionalText(value.email),
            password: value.password,
            firstName: value.firstName,
            lastName: value.lastName,
            employeeId: value.employeeMode === 'link' ? value.employeeId : undefined,
          },
      materials: {
        code: optionalText(value.code),
        name: value.name,
        registrationNumber: optionalText(value.registrationNumber),
        analyticCode: optionalText(value.analyticCode),
        isActive: Boolean(value.isActive),
      },
      articles: {
        code: value.code,
        name: value.name,
        type: value.type,
        unitIds: value.unitIds || [],
        isActive: Boolean(value.isActive),
      },
      units: {
        code: value.code,
        label: value.label,
        isHourUnit: Boolean(value.isHourUnit),
        isActive: Boolean(value.isActive),
      },
      tariffCategories: {
        name: value.name,
        isActive: Boolean(value.isActive),
      },
      tariffs: {
        articleId: value.articleId,
        unitId: value.unitId,
        categoryId: value.categoryId || null,
        label: value.label,
        unitPrice: optionalNumber(value.unitPrice),
        validFrom: optionalText(value.validFrom),
        validTo: optionalText(value.validTo),
        isActive: Boolean(value.isActive),
      },
    };

    return cleanPayload(byType[type]);
  }

  private emptyValue(
    type: AdminType,
    references: { articles: Article[]; units: Unit[]; tariffCategories: TariffCategory[] },
  ): any {
    const defaults: Record<AdminType, any> = {
      clients: { code: '', displayName: '', contactName: '', email: '', phone: '', notes: '', isActive: true },
      employees: { userId: '', code: '', firstName: '', lastName: '', email: '', phone: '', dailyMinutes: 420, isActive: true },
      users: {
        email: '',
        password: '',
        firstName: '',
        lastName: '',
        role: 'employee',
        employeeMode: 'create',
        employeeId: null,
        isActive: true,
      },
      materials: { code: '', name: '', registrationNumber: '', analyticCode: '', isActive: true },
      articles: { code: '', name: '', type: 'billable', unitIds: [], isActive: true },
      units: { code: '', label: '', isHourUnit: false, isActive: true },
      tariffCategories: { name: '', isActive: true },
      tariffs: {
        articleId: references.articles.find((article) => article.isActive)?.id || null,
        unitId: references.units.find((unit) => unit.isActive)?.id || null,
        categoryId: references.tariffCategories.find((category) => category.isActive)?.id || null,
        label: '',
        unitPrice: null,
        validFrom: '',
        validTo: '',
        isActive: true,
      },
    };

    return { ...defaults[type] };
  }
}

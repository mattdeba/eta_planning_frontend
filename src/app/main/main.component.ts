import { Component, Input, OnDestroy, OnInit } from '@angular/core';
import { FormArray, FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { forkJoin, Observable, Subject, of } from 'rxjs';
import { finalize, take, takeUntil } from 'rxjs/operators';
import { MessageService } from 'primeng/api';
import { AuthService, User } from '../data/auth.service';
import { EtaPlanningService } from '../data/eta-planning.service';
import {
  Article,
  ArticleType,
  Client,
  Employee,
  Eta,
  Material,
  MonthStat,
  Tariff,
  TariffCategory,
  TimeEntry,
  Unit,
  WeekStat,
} from '../data/eta-planning.models';

type ViewName = 'dashboard' | 'entries' | 'validation' | 'stats' | 'admin';
type AdminType = 'clients' | 'employees' | 'materials' | 'articles' | 'units' | 'tariffCategories' | 'tariffs';

interface SelectOption {
  label: string;
  value: string;
}

@Component({
  selector: 'app-main',
  templateUrl: './main.component.html',
  styleUrls: ['./main.component.scss'],
})
export class MainComponent implements OnInit, OnDestroy {
  @Input() user!: User;

  public view: ViewName = 'dashboard';
  public loading = false;
  public referencesLoading = false;
  public currentEta: Eta | null = null;

  public readonly selectedEtaControl = new FormControl<string | null>(null);
  public filtersForm: FormGroup;
  public statsFiltersForm: FormGroup;
  public entryForm: FormGroup;
  public adminForm: FormGroup;

  public clients: Client[] = [];
  public employees: Employee[] = [];
  public materials: Material[] = [];
  public articles: Article[] = [];
  public units: Unit[] = [];
  public tariffCategories: TariffCategory[] = [];
  public tariffs: Tariff[] = [];
  public entries: TimeEntry[] = [];
  public selectedEntries: TimeEntry[] = [];
  public weekStats: WeekStat[] = [];
  public monthStats: MonthStat[] = [];
  public etaOptions: SelectOption[] = [];
  public employeeOptions: SelectOption[] = [];
  public clientOptions: SelectOption[] = [];
  public materialOptions: SelectOption[] = [];
  public articleOptions: SelectOption[] = [];
  public tariffOptions: SelectOption[] = [];
  public unitOptions: SelectOption[] = [];
  public categoryOptions: SelectOption[] = [];


  public entryDialog = false;
  public selectedEntry: TimeEntry | null = null;

  public adminDialog = false;
  public adminType: AdminType = 'clients';
  public adminEdit: any = null;

  private readonly destroy$ = new Subject<void>();

  public readonly navItems: Array<{ view: ViewName; label: string; icon: string; admin?: boolean; validate?: boolean }> = [
    { view: 'dashboard', label: 'Accueil', icon: 'pi pi-home' },
    { view: 'entries', label: 'Saisies', icon: 'pi pi-calendar-plus' },
    { view: 'validation', label: 'Validation', icon: 'pi pi-check-square', validate: true },
    { view: 'stats', label: 'Stats', icon: 'pi pi-chart-bar' },
    { view: 'admin', label: 'Admin', icon: 'pi pi-cog', admin: true },
  ];

  public readonly validationOptions = [
    { label: 'Toutes', value: 'all' },
    { label: 'A valider', value: 'draft' },
    { label: 'Validees', value: 'validated' },
  ];

  public readonly articleTypeOptions: Array<{ label: string; value: ArticleType }> = [
    { label: 'Facturable', value: 'billable' },
    { label: 'Service client', value: 'client_service' },
    { label: 'Travail ETA', value: 'general_work' },
    { label: 'Absence', value: 'absence' },
    { label: 'Maintenance', value: 'maintenance' },
    { label: 'Deplacement', value: 'travel' },
    { label: 'Consommable', value: 'consumable' },
  ];

  public readonly adminTabs: Array<{ type: AdminType; label: string; icon: string }> = [
    { type: 'clients', label: 'Clients', icon: 'pi pi-building' },
    { type: 'employees', label: 'Employes', icon: 'pi pi-users' },
    { type: 'materials', label: 'Materiels', icon: 'pi pi-truck' },
    { type: 'articles', label: 'Articles', icon: 'pi pi-tags' },
    { type: 'units', label: 'Unites', icon: 'pi pi-sliders-h' },
    { type: 'tariffCategories', label: 'Categories', icon: 'pi pi-list' },
    { type: 'tariffs', label: 'Tarifs', icon: 'pi pi-euro' },
  ];

  constructor(
      private readonly etaPlanning: EtaPlanningService,
      private readonly messages: MessageService,
      public readonly auth: AuthService,
      private readonly fb: FormBuilder,
  ) {
    this.filtersForm = this.createFiltersForm();
    this.statsFiltersForm = this.createStatsFiltersForm();
    this.entryForm = this.createEntryForm();
    this.adminForm = this.createAdminForm();
  }

  ngOnInit(): void {
    const etaId = this.auth.currentEtaId || this.user.activeEtaId || null;
    this.selectedEtaControl.setValue(etaId, { emitEvent: false });

    if (etaId && etaId !== this.auth.currentEtaId) {
      this.auth.selectEta(etaId, false);
    }

    this.rebuildSelectOptions();
    this.resetPeriods();
    this.refreshAll();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  refreshAll(): void {
    this.loadReferences();
  }

  changeEta(etaId: string | null): void {
    if (!etaId || etaId === this.auth.currentEtaId) {
      return;
    }

    this.auth.selectEta(etaId, false);
    this.selectedEtaControl.setValue(etaId, { emitEvent: false });
    this.selectedEntries = [];
    this.refreshAll();
  }

  navigate(view: ViewName): void {
    this.view = view;
    if (view === 'entries' || view === 'validation') {
      this.loadEntries();
    }
    if (view === 'stats') {
      this.loadStats();
    }
  }

  loadReferences(): void {
    this.referencesLoading = true;

    forkJoin({
      eta: this.asObservable(this.etaPlanning.currentEta(), null),
      clients: this.asObservable(this.etaPlanning.listClients(), []),
      employees: this.asObservable(this.etaPlanning.listEmployees(), []),
      materials: this.asObservable(this.etaPlanning.listMaterials(), []),
      articles: this.asObservable(this.etaPlanning.listArticles(), []),
      units: this.asObservable(this.etaPlanning.listUnits(), []),
      tariffCategories: this.asObservable(this.etaPlanning.listTariffCategories(), []),
      tariffs: this.asObservable(this.etaPlanning.listTariffs(), []),
    })
        .pipe(
            take(1),
            finalize(() => {
              this.referencesLoading = false;
            }),
            takeUntil(this.destroy$),
        )
        .subscribe({
          next: (res) => {
            this.currentEta = res.eta;
            this.clients = res.clients || [];
            this.employees = res.employees || [];
            this.materials = res.materials || [];
            this.articles = res.articles || [];
            this.units = res.units || [];
            this.tariffCategories = res.tariffCategories || [];
            this.tariffs = res.tariffs || [];
            this.rebuildSelectOptions();

            this.loadEntries();
            this.loadStats();
          },
          error: (err) => this.toastError(err),
        });
  }

  loadEntries(): void {
    this.loading = true;

    this.asObservable(this.etaPlanning.searchTimeEntries(this.buildSearchPayload()), [])
        .pipe(
            take(1),
            finalize(() => {
              this.loading = false;
            }),
            takeUntil(this.destroy$),
        )
        .subscribe({
          next: (entries) => {
            this.entries = entries || [];
            this.selectedEntries = this.selectedEntries.filter((selected) =>
                this.entries.some((entry) => entry.id === selected.id),
            );
          },
          error: (err) => this.toastError(err),
        });
  }

  loadStats(): void {
    const { start, end, employeeIds } = this.statsFiltersForm.getRawValue();
    const selectedEmployeeIds = employeeIds?.length ? employeeIds : undefined;

    forkJoin({
      weeks: this.asObservable(this.etaPlanning.statsByWeeks(this.dateToIso(start), this.dateToIso(end), selectedEmployeeIds), []),
      months: this.asObservable(this.etaPlanning.statsByMonths(this.dateToIso(start), this.dateToIso(end), selectedEmployeeIds), []),
    })
        .pipe(take(1), takeUntil(this.destroy$))
        .subscribe({
          next: (res) => {
            this.weekStats = res.weeks || [];
            this.monthStats = res.months || [];
          },
          error: (err) => this.toastError(err),
        });
  }

  openEntryDialog(entry?: TimeEntry): void {
    this.selectedEntry = entry || null;
    this.resetEntryForm(entry ? this.entryToFormValue(entry) : undefined);
    this.applyEntryDefaults();
    this.entryDialog = true;
  }

  saveEntry(): void {
    if (this.entryForm.invalid) {
      this.entryForm.markAllAsTouched();
      this.toast('warn', 'Certains champs obligatoires sont manquants');
      return;
    }

    const payload = this.buildEntryPayload();
    const request = this.selectedEntry
        ? this.etaPlanning.updateTimeEntry(this.selectedEntry.id, payload)
        : this.etaPlanning.createTimeEntry(payload);

    this.asObservable(request, null).pipe(take(1), takeUntil(this.destroy$)).subscribe({
      next: () => {
        this.entryDialog = false;
        this.selectedEntry = null;
        this.loadEntries();
        this.loadStats();
        this.toast('success', 'Saisie enregistree');
      },
      error: (err) => this.toastError(err),
    });
  }

  deleteEntry(entry: TimeEntry): void {
    this.asObservable(this.etaPlanning.deleteTimeEntry(entry.id), null)
        .pipe(take(1), takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.selectedEntries = this.selectedEntries.filter((item) => item.id !== entry.id);
            this.loadEntries();
            this.loadStats();
            this.toast('success', 'Saisie supprimee');
          },
          error: (err) => this.toastError(err),
        });
  }

  validateSelected(): void {
    const ids = this.selectedEntries.map((entry) => entry.id);
    if (!ids.length) {
      this.toast('warn', 'Selectionnez au moins une saisie');
      return;
    }

    this.asObservable(this.etaPlanning.validateTimeEntries(ids), { validated: 0 })
        .pipe(take(1), takeUntil(this.destroy$))
        .subscribe({
          next: (res) => {
            this.toast('success', `${res.validated} saisie(s) validee(s)`);
            this.selectedEntries = [];
            this.loadEntries();
            this.loadStats();
          },
          error: (err) => this.toastError(err),
        });
  }

  addMaterialRow(): void {
    this.materialsArray.push(this.createMaterialFormGroup());
  }

  removeMaterialRow(index: number): void {
    this.materialsArray.removeAt(index);
  }

  addQuantityRow(): void {
    this.quantitiesArray.push(this.createQuantityFormGroup());
  }

  removeQuantityRow(index: number): void {
    this.quantitiesArray.removeAt(index);
  }

  addConsumableRow(): void {
    const consumableArticle = this.articles.find((article) => article.type === 'consumable' && article.isActive);
    this.consumablesArray.push(
        this.createConsumableFormGroup({
          materialId: null,
          articleId: consumableArticle?.id || null,
          tariffId: null,
          quantity: 1,
          meterStart: null,
          meterEnd: null,
        }),
    );
  }

  removeConsumableRow(index: number): void {
    this.consumablesArray.removeAt(index);
  }

  openAdminDialog(type: AdminType, row?: any): void {
    this.adminType = type;
    this.adminEdit = row || null;
    this.resetAdminForm(type, row ? this.adminToFormValue(type, row) : undefined);
    this.adminDialog = true;
  }

  saveAdmin(): void {
    if (this.adminForm.invalid) {
      this.adminForm.markAllAsTouched();
      this.toast('warn', 'Certains champs obligatoires sont manquants');
      return;
    }

    const body = this.buildAdminPayload();
    const request = this.adminEdit
        ? this.updateAdminRequest(this.adminType, this.adminEdit.id, body)
        : this.createAdminRequest(this.adminType, body);

    this.asObservable(request, null).pipe(take(1), takeUntil(this.destroy$)).subscribe({
      next: () => {
        this.adminDialog = false;
        this.loadReferences();
        this.toast('success', 'Configuration enregistree');
      },
      error: (err: any) => this.toastError(err),
    });
  }

  toggleStaticRow(type: AdminType, row: any): void {
    const body = { isActive: !row.isActive };
    this.asObservable(this.updateAdminRequest(type, row.id, body), null)
        .pipe(take(1), takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.loadReferences();
            this.toast('success', row.isActive ? 'Element desactive' : 'Element reactive');
          },
          error: (err: any) => this.toastError(err),
        });
  }

  private rebuildSelectOptions(): void {
    this.etaOptions = (this.user?.memberships || []).map((membership) => ({
      label: membership.etaName || membership.etaId,
      value: membership.etaId,
    }));

    this.employeeOptions = this.employees.map((employee) => ({
      label: `${employee.firstName} ${employee.lastName}${employee.isActive ? '' : ' (inactif)'}`,
      value: employee.id,
    }));

    this.clientOptions = this.clients.map((client) => ({
      label: `${client.displayName}${client.isActive ? '' : ' (inactif)'}`,
      value: client.id,
    }));

    this.materialOptions = this.materials.map((material) => ({
      label: `${material.name}${material.code ? ` (${material.code})` : ''}${material.isActive ? '' : ' (inactif)'}`,
      value: material.id,
    }));

    this.articleOptions = this.articles.map((article) => ({
      label: `${article.code} - ${article.name}${article.isActive ? '' : ' (inactif)'}`,
      value: article.id,
    }));

    this.tariffOptions = this.tariffs.map((tariff) => ({
      label: `${tariff.label}${tariff.unit?.code ? ` / ${tariff.unit.code}` : ''}${tariff.isActive ? '' : ' (inactif)'}`,
      value: tariff.id,
    }));

    this.unitOptions = this.units.map((unit) => ({
      label: `${unit.code} - ${unit.label}${unit.isActive ? '' : ' (inactif)'}`,
      value: unit.id,
    }));

    this.categoryOptions = this.tariffCategories.map((category) => ({
      label: `${category.name}${category.isActive ? '' : ' (inactif)'}`,
      value: category.id,
    }));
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

  adminControl(name: string): FormControl {
    const control = this.adminForm.get(name);
    if (!control) {
      throw new Error(`Admin form control not found: ${name}`);
    }
    return control as FormControl;
  }

  get unvalidatedEntries(): TimeEntry[] {
    return this.entries.filter((entry) => !entry.validatedAt);
  }

  get totalMinutes(): number {
    return this.entries.reduce((sum, entry) => sum + (entry.employeeMinutes || 0), 0);
  }

  get totalKm(): number {
    return this.entries.reduce((sum, entry) => sum + Number(entry.personalKm || 0), 0);
  }

  get usedMaterialsCount(): number {
    return new Set(
        this.entries.flatMap((entry) => (entry.materials || []).map((item) => item.materialId)),
    ).size;
  }

  employeeLabel(employee?: Employee | null): string {
    if (!employee) return '-';
    return `${employee.firstName} ${employee.lastName}`;
  }

  entryMaterialLabel(entry: TimeEntry): string {
    const names = (entry.materials || []).map((item) => item.material?.name).filter(Boolean);
    return names.length ? names.join(', ') : '-';
  }

  formatMinutes(minutes?: number | null): string {
    const value = Number(minutes || 0);
    const hours = Math.floor(value / 60);
    const mins = value % 60;
    return `${hours}h${String(mins).padStart(2, '0')}`;
  }

  articleTypeLabel(type: ArticleType | string | null | undefined): string {
    return this.articleTypeOptions.find((option) => option.value === type)?.label || '-';
  }

  statusSeverity(active: boolean): 'success' | 'danger' {
    return active ? 'success' : 'danger';
  }

  validationSeverity(entry: TimeEntry): 'success' | 'warning' {
    return entry.validatedAt ? 'success' : 'warning';
  }

  validationLabel(entry: TimeEntry): string {
    return entry.validatedAt ? 'Validee' : 'A valider';
  }

  private createFiltersForm(): FormGroup {
    return this.fb.group({
      start: [null],
      end: [null],
      clientIds: [[]],
      employeeIds: [[]],
      materialIds: [[]],
      articleIds: [[]],
      validated: ['all'],
    });
  }

  private createStatsFiltersForm(): FormGroup {
    return this.fb.group({
      start: [null],
      end: [null],
      employeeIds: [[]],
    });
  }

  private createEntryForm(value?: any): FormGroup {
    const defaults = value || this.emptyEntryFormValue();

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
      materials: this.fb.array((defaults.materials || []).map((row: any) => this.createMaterialFormGroup(row))),
      quantities: this.fb.array((defaults.quantities || []).map((row: any) => this.createQuantityFormGroup(row))),
      consumables: this.fb.array((defaults.consumables || []).map((row: any) => this.createConsumableFormGroup(row))),
    });
  }

  private resetEntryForm(value?: any): void {
    const defaults = value || this.emptyEntryFormValue();

    this.entryForm.reset(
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

    this.entryForm.setControl(
        'materials',
        this.fb.array((defaults.materials || []).map((row: any) => this.createMaterialFormGroup(row))),
    );
    this.entryForm.setControl(
        'quantities',
        this.fb.array((defaults.quantities || []).map((row: any) => this.createQuantityFormGroup(row))),
    );
    this.entryForm.setControl(
        'consumables',
        this.fb.array((defaults.consumables || []).map((row: any) => this.createConsumableFormGroup(row))),
    );

    this.entryForm.markAsPristine();
    this.entryForm.markAsUntouched();
  }

  private createMaterialFormGroup(value?: any): FormGroup {
    return this.fb.group({
      materialId: [value?.materialId || null],
      meterStart: [value?.meterStart ?? null],
      meterEnd: [value?.meterEnd ?? null],
    });
  }

  private createQuantityFormGroup(value?: any): FormGroup {
    return this.fb.group({
      tariffId: [value?.tariffId || null],
      quantity: [value?.quantity ?? 1],
    });
  }

  private createConsumableFormGroup(value?: any): FormGroup {
    return this.fb.group({
      materialId: [value?.materialId || null],
      articleId: [value?.articleId || null],
      tariffId: [value?.tariffId || null],
      quantity: [value?.quantity ?? 1],
      meterStart: [value?.meterStart ?? null],
      meterEnd: [value?.meterEnd ?? null],
    });
  }

  private resetPeriods(): void {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

    this.filtersForm.patchValue({ start, end });
    this.statsFiltersForm.patchValue({ start, end });
  }

  private buildSearchPayload(): any {
    const filters = this.filtersForm.getRawValue();
    const payload: any = {
      start: this.dateToIso(filters.start),
      end: this.dateToIso(filters.end),
    };

    if (filters.clientIds?.length) payload.clientIds = filters.clientIds;
    if (filters.employeeIds?.length) payload.employeeIds = filters.employeeIds;
    if (filters.materialIds?.length) payload.materialIds = filters.materialIds;
    if (filters.articleIds?.length) payload.articleIds = filters.articleIds;
    if (filters.validated === 'validated') payload.isValidated = true;
    if (filters.validated === 'draft') payload.isValidated = false;

    return payload;
  }

  private emptyEntryFormValue(): any {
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

  private applyEntryDefaults(): void {
    const employeeId = this.entryForm.get('employeeId');
    const articleId = this.entryForm.get('articleId');

    if (!employeeId?.value) {
      employeeId?.setValue(this.employees.find((employee) => employee.isActive)?.id || null);
    }

    if (!articleId?.value) {
      articleId?.setValue(
          this.articles.find((article) => article.isActive && article.type === 'billable')?.id ||
          this.articles.find((article) => article.isActive)?.id ||
          null,
      );
    }
  }

  private entryToFormValue(entry: TimeEntry): any {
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

  private buildEntryPayload(): any {
    const form = this.entryForm.getRawValue();

    return this.cleanPayload({
      clientId: form.clientId || null,
      employeeId: form.employeeId,
      articleId: form.articleId,
      startAt: this.dateToIso(form.startAt),
      endAt: this.dateToIso(form.endAt),
      durationMinutes: this.optionalNumber(form.durationMinutes),
      employeeMinutes: this.optionalNumber(form.employeeMinutes),
      comment: this.optionalText(form.comment),
      personalKm: Number(form.personalKm || 0),
      personalAmount: Number(form.personalAmount || 0),
      halfDay: Boolean(form.halfDay),
      materials: (form.materials || [])
          .filter((row: any) => row.materialId)
          .map((row: any) => ({
            materialId: row.materialId,
            meterStart: this.optionalNumber(row.meterStart),
            meterEnd: this.optionalNumber(row.meterEnd),
          })),
      quantities: (form.quantities || [])
          .filter((row: any) => row.tariffId && row.quantity !== null && row.quantity !== undefined)
          .map((row: any) => ({
            tariffId: row.tariffId,
            quantity: Number(row.quantity),
          })),
      consumables: (form.consumables || [])
          .filter((row: any) => row.articleId && row.quantity !== null && row.quantity !== undefined)
          .map((row: any) => ({
            materialId: row.materialId || null,
            articleId: row.articleId,
            tariffId: row.tariffId || null,
            quantity: Number(row.quantity),
            meterStart: this.optionalNumber(row.meterStart),
            meterEnd: this.optionalNumber(row.meterEnd),
          })),
    });
  }

  private createAdminForm(): FormGroup {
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
      phone: [''],
      notes: [''],
      dailyMinutes: [420],
      registrationNumber: [''],
      analyticCode: [''],
      type: ['billable'],
      articleId: [null],
      unitId: [null],
      categoryId: [null],
      unitPrice: [null],
      validFrom: [''],
      validTo: [''],
      isActive: [true],
    });
  }

  private resetAdminForm(type: AdminType, value?: any): void {
    const form = value || this.emptyAdminFormValue(type);

    this.adminForm.clearValidators();
    Object.values(this.adminForm.controls).forEach((control) => {
      control.clearValidators();
      control.setErrors(null);
    });

    this.adminForm.reset(
        {
          userId: form.userId ?? '',
          code: form.code ?? '',
          displayName: form.displayName ?? '',
          firstName: form.firstName ?? '',
          lastName: form.lastName ?? '',
          name: form.name ?? '',
          label: form.label ?? '',
          contactName: form.contactName ?? '',
          email: form.email ?? '',
          phone: form.phone ?? '',
          notes: form.notes ?? '',
          dailyMinutes: form.dailyMinutes ?? 420,
          registrationNumber: form.registrationNumber ?? '',
          analyticCode: form.analyticCode ?? '',
          type: form.type ?? 'billable',
          articleId: form.articleId ?? null,
          unitId: form.unitId ?? null,
          categoryId: form.categoryId ?? null,
          unitPrice: form.unitPrice ?? null,
          validFrom: form.validFrom ?? '',
          validTo: form.validTo ?? '',
          isActive: form.isActive ?? true,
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
      const control = this.adminForm.get(controlName);
      control?.setValidators(validators);
      control?.updateValueAndValidity({ emitEvent: false });
    });

    this.adminForm.updateValueAndValidity({ emitEvent: false });
    this.adminForm.markAsPristine();
    this.adminForm.markAsUntouched();
  }

  private emptyAdminFormValue(type: AdminType): any {
    const defaults: Record<AdminType, any> = {
      clients: { code: '', displayName: '', contactName: '', email: '', phone: '', notes: '', isActive: true },
      employees: { userId: '', code: '', firstName: '', lastName: '', email: '', phone: '', dailyMinutes: 420, isActive: true },
      materials: { code: '', name: '', registrationNumber: '', analyticCode: '', isActive: true },
      articles: { code: '', name: '', type: 'billable', isActive: true },
      units: { code: '', label: '', isActive: true },
      tariffCategories: { name: '', isActive: true },
      tariffs: {
        articleId: this.articles.find((article) => article.isActive)?.id || null,
        unitId: this.units.find((unit) => unit.isActive)?.id || null,
        categoryId: this.tariffCategories.find((category) => category.isActive)?.id || null,
        label: '',
        unitPrice: null,
        validFrom: '',
        validTo: '',
        isActive: true,
      },
    };

    return { ...defaults[type] };
  }

  private adminToFormValue(type: AdminType, row: any): any {
    const form = { ...row };
    if (type === 'tariffs') {
      form.articleId = row.articleId || row.article?.id || null;
      form.unitId = row.unitId || row.unit?.id || null;
      form.categoryId = row.categoryId || row.category?.id || null;
      form.validFrom = row.validFrom || '';
      form.validTo = row.validTo || '';
    }
    return form;
  }

  private buildAdminPayload(): any {
    const form = this.adminForm.getRawValue();
    const byType: Record<AdminType, any> = {
      clients: {
        code: this.optionalText(form.code),
        displayName: form.displayName,
        contactName: this.optionalText(form.contactName),
        email: this.optionalText(form.email),
        phone: this.optionalText(form.phone),
        notes: this.optionalText(form.notes),
        isActive: Boolean(form.isActive),
      },
      employees: {
        userId: this.optionalText(form.userId),
        code: this.optionalText(form.code),
        firstName: form.firstName,
        lastName: form.lastName,
        email: this.optionalText(form.email),
        phone: this.optionalText(form.phone),
        dailyMinutes: Number(form.dailyMinutes || 420),
        isActive: Boolean(form.isActive),
      },
      materials: {
        code: this.optionalText(form.code),
        name: form.name,
        registrationNumber: this.optionalText(form.registrationNumber),
        analyticCode: this.optionalText(form.analyticCode),
        isActive: Boolean(form.isActive),
      },
      articles: {
        code: form.code,
        name: form.name,
        type: form.type,
        isActive: Boolean(form.isActive),
      },
      units: {
        code: form.code,
        label: form.label,
        isActive: Boolean(form.isActive),
      },
      tariffCategories: {
        name: form.name,
        isActive: Boolean(form.isActive),
      },
      tariffs: {
        articleId: form.articleId,
        unitId: form.unitId,
        categoryId: form.categoryId || null,
        label: form.label,
        unitPrice: this.optionalNumber(form.unitPrice),
        validFrom: this.optionalText(form.validFrom),
        validTo: this.optionalText(form.validTo),
        isActive: Boolean(form.isActive),
      },
    };

    return this.cleanPayload(byType[this.adminType]);
  }

  private createAdminRequest(type: AdminType, body: any): Observable<any> {
    const requests: Record<AdminType, () => Observable<any>> = {
      clients: () => this.etaPlanning.createClient(body),
      employees: () => this.etaPlanning.createEmployee(body),
      materials: () => this.etaPlanning.createMaterial(body),
      articles: () => this.etaPlanning.createArticle(body),
      units: () => this.etaPlanning.createUnit(body),
      tariffCategories: () => this.etaPlanning.createTariffCategory(body),
      tariffs: () => this.etaPlanning.createTariff(body),
    };

    return requests[type]();
  }

  private updateAdminRequest(type: AdminType, id: string, body: any): Observable<any> {
    const requests: Record<AdminType, () => Observable<any>> = {
      clients: () => this.etaPlanning.updateClient(id, body),
      employees: () => this.etaPlanning.updateEmployee(id, body),
      materials: () => this.etaPlanning.updateMaterial(id, body),
      articles: () => this.etaPlanning.updateArticle(id, body),
      units: () => this.etaPlanning.updateUnit(id, body),
      tariffCategories: () => this.etaPlanning.updateTariffCategory(id, body),
      tariffs: () => this.etaPlanning.updateTariff(id, body),
    };

    return requests[type]();
  }

  private asObservable<T>(source: Observable<T> | null | undefined, fallback: any): Observable<T> {
    return source || of(fallback as T);
  }

  private optionalText(value: any): string | null {
    const normalized = String(value ?? '').trim();
    return normalized ? normalized : null;
  }

  private optionalNumber(value: any): number | null {
    if (value === null || value === undefined || value === '') {
      return null;
    }

    return Number(value);
  }

  private cleanPayload<T extends Record<string, any>>(payload: T): T {
    Object.keys(payload).forEach((key) => {
      if (payload[key] === undefined) {
        delete payload[key];
      }
    });
    return payload;
  }

  private dateToIso(value: Date | string | null): string {
    if (!value) {
      return new Date().toISOString();
    }

    return new Date(value).toISOString();
  }

  private toast(severity: 'success' | 'info' | 'warn' | 'error', detail: string): void {
    this.messages.add({ severity, summary: 'ETA Planning', detail });
  }

  private toastError(err: any): void {
    this.toast('error', err?.error?.message || err.message || 'Erreur API');
  }
}

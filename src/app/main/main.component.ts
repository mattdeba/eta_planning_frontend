import { Component, Input, OnInit } from '@angular/core';
import { forkJoin } from 'rxjs';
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
export class MainComponent implements OnInit {
  @Input() user!: User;

  public view: ViewName = 'dashboard';
  public loading = false;
  public referencesLoading = false;
  public currentEta: Eta | null = null;
  public selectedEtaId: string | null = null;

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

  public entryDialog = false;
  public selectedEntry: TimeEntry | null = null;
  public entryForm: any = this.emptyEntryForm();

  public adminDialog = false;
  public adminType: AdminType = 'clients';
  public adminForm: any = {};
  public adminEdit: any = null;

  public filters: any = {
    start: null,
    end: null,
    clientIds: [],
    employeeIds: [],
    materialIds: [],
    articleIds: [],
    validated: 'all',
  };

  public statsFilters: any = {
    start: null,
    end: null,
    employeeIds: [],
  };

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
  ) {}

  ngOnInit(): void {
    this.selectedEtaId = this.auth.currentEtaId || this.user.activeEtaId;
    this.resetPeriods();
    this.refreshAll();
  }

  refreshAll(): void {
    this.loadReferences();
  }

  changeEta(etaId: string): void {
    this.auth.selectEta(etaId, false);
    this.selectedEtaId = etaId;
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
      eta: this.etaPlanning.currentEta(),
      clients: this.etaPlanning.listClients(),
      employees: this.etaPlanning.listEmployees(),
      materials: this.etaPlanning.listMaterials(),
      articles: this.etaPlanning.listArticles(),
      units: this.etaPlanning.listUnits(),
      tariffCategories: this.etaPlanning.listTariffCategories(),
      tariffs: this.etaPlanning.listTariffs(),
    }).subscribe({
      next: (res) => {
        this.currentEta = res.eta;
        this.clients = res.clients || [];
        this.employees = res.employees || [];
        this.materials = res.materials || [];
        this.articles = res.articles || [];
        this.units = res.units || [];
        this.tariffCategories = res.tariffCategories || [];
        this.tariffs = res.tariffs || [];
        this.referencesLoading = false;
        this.loadEntries();
        this.loadStats();
      },
      error: (err) => {
        this.referencesLoading = false;
        this.toastError(err);
      },
    });
  }

  loadEntries(): void {
    this.loading = true;
    this.etaPlanning.searchTimeEntries(this.buildSearchPayload()).subscribe({
      next: (entries) => {
        this.entries = entries || [];
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        this.toastError(err);
      },
    });
  }

  loadStats(): void {
    const start = this.dateToIso(this.statsFilters.start);
    const end = this.dateToIso(this.statsFilters.end);
    const employeeIds = this.statsFilters.employeeIds?.length ? this.statsFilters.employeeIds : undefined;

    forkJoin({
      weeks: this.etaPlanning.statsByWeeks(start, end, employeeIds),
      months: this.etaPlanning.statsByMonths(start, end, employeeIds),
    }).subscribe({
      next: (res) => {
        this.weekStats = res.weeks || [];
        this.monthStats = res.months || [];
      },
      error: (err) => this.toastError(err),
    });
  }

  openEntryDialog(entry?: TimeEntry): void {
    this.selectedEntry = entry || null;
    this.entryForm = entry ? this.entryToForm(entry) : this.emptyEntryForm();
    this.applyEntryDefaults();
    this.entryDialog = true;
  }

  saveEntry(): void {
    const payload = this.buildEntryPayload();
    const request = this.selectedEntry
      ? this.etaPlanning.updateTimeEntry(this.selectedEntry.id, payload)
      : this.etaPlanning.createTimeEntry(payload);

    request.subscribe({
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
    this.etaPlanning.deleteTimeEntry(entry.id).subscribe({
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

    this.etaPlanning.validateTimeEntries(ids).subscribe({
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
    this.entryForm.materials.push({ materialId: null, meterStart: null, meterEnd: null });
  }

  removeMaterialRow(index: number): void {
    this.entryForm.materials.splice(index, 1);
  }

  addQuantityRow(): void {
    this.entryForm.quantities.push({ tariffId: null, quantity: 1 });
  }

  removeQuantityRow(index: number): void {
    this.entryForm.quantities.splice(index, 1);
  }

  addConsumableRow(): void {
    const consumableArticle = this.articles.find((article) => article.type === 'consumable' && article.isActive);
    this.entryForm.consumables.push({
      materialId: null,
      articleId: consumableArticle?.id || null,
      tariffId: null,
      quantity: 1,
      meterStart: null,
      meterEnd: null,
    });
  }

  removeConsumableRow(index: number): void {
    this.entryForm.consumables.splice(index, 1);
  }

  openAdminDialog(type: AdminType, row?: any): void {
    this.adminType = type;
    this.adminEdit = row || null;
    this.adminForm = row ? this.adminToForm(type, row) : this.emptyAdminForm(type);
    this.adminDialog = true;
  }

  saveAdmin(): void {
    const body = this.buildAdminPayload();
    const request = this.adminEdit
      ? this.updateAdminRequest(this.adminType, this.adminEdit.id, body)
      : this.createAdminRequest(this.adminType, body);

    request.subscribe({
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
    this.updateAdminRequest(type, row.id, body).subscribe({
      next: () => {
        this.loadReferences();
        this.toast('success', row.isActive ? 'Element desactive' : 'Element reactive');
      },
      error: (err: any) => this.toastError(err),
    });
  }

  get etaOptions(): SelectOption[] {
    return this.user.memberships.map((membership) => ({
      label: membership.etaName || membership.etaId,
      value: membership.etaId,
    }));
  }

  get employeeOptions(): SelectOption[] {
    return this.employees.map((employee) => ({
      label: `${employee.firstName} ${employee.lastName}${employee.isActive ? '' : ' (inactif)'}`,
      value: employee.id,
    }));
  }

  get clientOptions(): SelectOption[] {
    return this.clients.map((client) => ({
      label: `${client.displayName}${client.isActive ? '' : ' (inactif)'}`,
      value: client.id,
    }));
  }

  get materialOptions(): SelectOption[] {
    return this.materials.map((material) => ({
      label: `${material.name}${material.code ? ` (${material.code})` : ''}${material.isActive ? '' : ' (inactif)'}`,
      value: material.id,
    }));
  }

  get articleOptions(): SelectOption[] {
    return this.articles.map((article) => ({
      label: `${article.code} - ${article.name}${article.isActive ? '' : ' (inactif)'}`,
      value: article.id,
    }));
  }

  get tariffOptions(): SelectOption[] {
    return this.tariffs.map((tariff) => ({
      label: `${tariff.label}${tariff.unit?.code ? ` / ${tariff.unit.code}` : ''}${tariff.isActive ? '' : ' (inactif)'}`,
      value: tariff.id,
    }));
  }

  get unitOptions(): SelectOption[] {
    return this.units.map((unit) => ({
      label: `${unit.code} - ${unit.label}${unit.isActive ? '' : ' (inactif)'}`,
      value: unit.id,
    }));
  }

  get categoryOptions(): SelectOption[] {
    return this.tariffCategories.map((category) => ({
      label: `${category.name}${category.isActive ? '' : ' (inactif)'}`,
      value: category.id,
    }));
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

  private resetPeriods(): void {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

    this.filters.start = start;
    this.filters.end = end;
    this.statsFilters.start = start;
    this.statsFilters.end = end;
  }

  private buildSearchPayload(): any {
    const payload: any = {
      start: this.dateToIso(this.filters.start),
      end: this.dateToIso(this.filters.end),
    };

    if (this.filters.clientIds?.length) payload.clientIds = this.filters.clientIds;
    if (this.filters.employeeIds?.length) payload.employeeIds = this.filters.employeeIds;
    if (this.filters.materialIds?.length) payload.materialIds = this.filters.materialIds;
    if (this.filters.articleIds?.length) payload.articleIds = this.filters.articleIds;
    if (this.filters.validated === 'validated') payload.isValidated = true;
    if (this.filters.validated === 'draft') payload.isValidated = false;

    return payload;
  }

  private emptyEntryForm(): any {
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
    if (!this.entryForm.employeeId) {
      this.entryForm.employeeId = this.employees.find((employee) => employee.isActive)?.id || null;
    }
    if (!this.entryForm.articleId) {
      this.entryForm.articleId =
        this.articles.find((article) => article.isActive && article.type === 'billable')?.id ||
        this.articles.find((article) => article.isActive)?.id ||
        null;
    }
  }

  private entryToForm(entry: TimeEntry): any {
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
    return this.cleanPayload({
      clientId: this.entryForm.clientId,
      employeeId: this.entryForm.employeeId,
      articleId: this.entryForm.articleId,
      startAt: this.dateToIso(this.entryForm.startAt),
      endAt: this.dateToIso(this.entryForm.endAt),
      durationMinutes: this.optionalNumber(this.entryForm.durationMinutes),
      employeeMinutes: this.optionalNumber(this.entryForm.employeeMinutes),
      comment: this.optionalText(this.entryForm.comment),
      personalKm: Number(this.entryForm.personalKm || 0),
      personalAmount: Number(this.entryForm.personalAmount || 0),
      halfDay: Boolean(this.entryForm.halfDay),
      materials: this.entryForm.materials
        .filter((row: any) => row.materialId)
        .map((row: any) => ({
          materialId: row.materialId,
          meterStart: this.optionalNumber(row.meterStart),
          meterEnd: this.optionalNumber(row.meterEnd),
        })),
      quantities: this.entryForm.quantities
        .filter((row: any) => row.tariffId && row.quantity !== null && row.quantity !== undefined)
        .map((row: any) => ({
          tariffId: row.tariffId,
          quantity: Number(row.quantity),
        })),
      consumables: this.entryForm.consumables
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

  private emptyAdminForm(type: AdminType): any {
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

  private adminToForm(type: AdminType, row: any): any {
    const form = { ...row };
    if (type === 'tariffs') {
      form.validFrom = row.validFrom || '';
      form.validTo = row.validTo || '';
    }
    return form;
  }

  private buildAdminPayload(): any {
    const form = this.adminForm;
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

  private createAdminRequest(type: AdminType, body: any): any {
    const requests: Record<AdminType, () => any> = {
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

  private updateAdminRequest(type: AdminType, id: string, body: any): any {
    const requests: Record<AdminType, () => any> = {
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

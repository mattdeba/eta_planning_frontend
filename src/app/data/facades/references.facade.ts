import { Injectable } from '@angular/core';
import { distinctUntilChanged, map, Observable, shareReplay, Subject } from 'rxjs';
import { Article, Client, Employee, Eta, EtaUserAccount, Material, Tariff, TariffCategory, Unit } from '../eta-planning.models';
import { ReferencesStore } from '../stores/references/references.store';
import { ReferencesState } from '../stores/references/references.state';
import { AdminType, SelectOption, ACTIVITY_ARTICLE_TYPES } from '../../shared/planning.constants';

const toArticleOption = (article: Article): SelectOption => ({
  label: `${article.code} - ${article.name}${article.isActive ? '' : ' (inactif)'}`,
  value: article.id,
});

@Injectable({ providedIn: 'root' })
export class ReferencesFacade {
  private readonly errorSubject = new Subject<any>();
  public readonly error$ = this.errorSubject.asObservable();

  constructor(private readonly referencesStore: ReferencesStore) {}

  public readonly state$: Observable<ReferencesState> = this.referencesStore.state$.pipe(shareReplay(1));
  public readonly currentEta$: Observable<Eta | null> = this.select((state) => state.currentEta);
  public readonly clients$: Observable<Client[]> = this.select((state) => state.clients);
  public readonly employees$: Observable<Employee[]> = this.select((state) => state.employees);
  public readonly etaUsers$: Observable<EtaUserAccount[]> = this.select((state) => state.etaUsers);
  public readonly materials$: Observable<Material[]> = this.select((state) => state.materials);
  public readonly articles$: Observable<Article[]> = this.select((state) => state.articles);
  public readonly units$: Observable<Unit[]> = this.select((state) => state.units);
  public readonly tariffCategories$: Observable<TariffCategory[]> = this.select((state) => state.tariffCategories);
  public readonly tariffs$: Observable<Tariff[]> = this.select((state) => state.tariffs);
  public readonly loading$: Observable<boolean> = this.select((state) => state.loading);

  public readonly employeeOptions$ = this.employees$.pipe(
    map((employees) =>
      employees.map((employee) => ({
        label: `${employee.firstName} ${employee.lastName}${employee.isActive ? '' : ' (inactif)'}`,
        value: employee.id,
      })),
    ),
  );

  public readonly linkableEmployeeOptions$ = this.employees$.pipe(
    map((employees) =>
      employees
        .filter((employee) => !employee.userId)
        .map((employee) => ({
          label: `${employee.firstName} ${employee.lastName}${employee.isActive ? '' : ' (inactif)'}`,
          value: employee.id,
        })),
    ),
  );

  public readonly clientOptions$ = this.clients$.pipe(
    map((clients) =>
      clients.map((client) => ({
        label: `${client.displayName}${client.isActive ? '' : ' (inactif)'}`,
        value: client.id,
      })),
    ),
  );

  public readonly materialOptions$ = this.materials$.pipe(
    map((materials) =>
      materials.map((material) => ({
        label: `${material.name}${material.code ? ` (${material.code})` : ''}${material.isActive ? '' : ' (inactif)'}`,
        value: material.id,
      })),
    ),
  );

  public readonly articleOptions$ = this.articles$.pipe(
    map((articles) => articles.map(toArticleOption)),
  );

  /** Activites (articles facturables) du selecteur principal des saisies. */
  public readonly activityOptions$ = this.articles$.pipe(
    map((articles) =>
      articles
        .filter((article) => ACTIVITY_ARTICLE_TYPES.includes(article.type))
        .map(toArticleOption),
    ),
  );

  /** Consommables du sous-formulaire « Consommables » des saisies. */
  public readonly consumableOptions$ = this.articles$.pipe(
    map((articles) =>
      articles
        .filter((article) => article.type === 'consumable')
        .map(toArticleOption),
    ),
  );

  public readonly tariffOptions$ = this.tariffs$.pipe(
    map((tariffs) =>
      tariffs.map((tariff) => ({
        label: `${tariff.label}${tariff.unit?.code ? ` / ${tariff.unit.code}` : ''}${tariff.isActive ? '' : ' (inactif)'}`,
        value: tariff.id,
      })),
    ),
  );

  public readonly unitOptions$ = this.units$.pipe(
    map((units) =>
      units.map((unit) => ({
        label: `${unit.code} - ${unit.label}${unit.isActive ? '' : ' (inactif)'}`,
        value: unit.id,
      })),
    ),
  );

  public readonly categoryOptions$ = this.tariffCategories$.pipe(
    map((categories) =>
      categories.map((category) => ({
        label: `${category.name}${category.isActive ? '' : ' (inactif)'}`,
        value: category.id,
      })),
    ),
  );

  loadReferences(): void {
    this.referencesStore.loadReferences().subscribe({
      error: (err) => this.errorSubject.next(err),
    });
  }

  saveStatic(type: AdminType, id: string | null, body: any): Observable<any> {
    return id ? this.referencesStore.updateStatic(type, id, body) : this.referencesStore.createStatic(type, body);
  }

  toggleStatic(type: AdminType, row: any): Observable<any> {
    return this.referencesStore.updateStatic(type, row.id, { isActive: !row.isActive });
  }

  private select<T>(selector: (state: ReferencesState) => T): Observable<T> {
    return this.state$.pipe(map(selector), distinctUntilChanged());
  }
}

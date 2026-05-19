import { Injectable } from '@angular/core';
import { Store } from 'rxjs-observable-store';
import { finalize, forkJoin, map, Observable, switchMap, tap } from 'rxjs';
import { Article, Client, Employee, EtaUserAccount, Material, Tariff, TariffCategory, Unit } from '../../eta-planning.models';
import { EtaPlanningService } from '../../eta-planning.service';
import { AuthService } from '../../auth.service';
import { AdminType } from '../../../shared/planning.constants';
import { defaultReferencesState, ReferencesState } from './references.state';

@Injectable({ providedIn: 'root' })
export class ReferencesStore extends Store<ReferencesState> {
  constructor(
    private readonly etaPlanning: EtaPlanningService,
    private readonly auth: AuthService,
  ) {
    super(defaultReferencesState);
  }

  loadReferences(): Observable<ReferencesState> {
    this.setState({ ...this.state, loading: true });

    const requests = {
      currentEta: this.etaPlanning.currentEta(),
      clients: this.etaPlanning.listClients(),
      employees: this.etaPlanning.listEmployees(),
      materials: this.etaPlanning.listMaterials(),
      articles: this.etaPlanning.listArticles(),
      units: this.etaPlanning.listUnits(),
      tariffCategories: this.etaPlanning.listTariffCategories(),
      tariffs: this.etaPlanning.listTariffs(),
      ...(this.auth.canAdmin ? { etaUsers: this.etaPlanning.listEtaUsers() } : {}),
    };

    return forkJoin(requests).pipe(
      map((references) => ({
        ...this.state,
        ...references,
        etaUsers: references.etaUsers || [],
        loading: false,
      })),
      tap((state) => this.setState(state)),
      finalize(() => this.setState({ ...this.state, loading: false })),
    );
  }

  createStatic(type: AdminType, body: any): Observable<any> {
    return this.createRequest(type, body).pipe(switchMap((result) => this.loadReferences().pipe(map(() => result))));
  }

  updateStatic(type: AdminType, id: string, body: any): Observable<any> {
    return this.updateRequest(type, id, body).pipe(switchMap((result) => this.loadReferences().pipe(map(() => result))));
  }

  private createRequest(type: AdminType, body: any): Observable<Client | Employee | EtaUserAccount | Material | Article | Unit | TariffCategory | Tariff> {
    const requests: Record<AdminType, () => Observable<any>> = {
      clients: () => this.etaPlanning.createClient(body),
      employees: () => this.etaPlanning.createEmployee(body),
      users: () => this.etaPlanning.createEtaUser(body),
      materials: () => this.etaPlanning.createMaterial(body),
      articles: () => this.etaPlanning.createArticle(body),
      units: () => this.etaPlanning.createUnit(body),
      tariffCategories: () => this.etaPlanning.createTariffCategory(body),
      tariffs: () => this.etaPlanning.createTariff(body),
    };

    return requests[type]();
  }

  private updateRequest(type: AdminType, id: string, body: any): Observable<Client | Employee | EtaUserAccount | Material | Article | Unit | TariffCategory | Tariff> {
    const requests: Record<AdminType, () => Observable<any>> = {
      clients: () => this.etaPlanning.updateClient(id, body),
      employees: () => this.etaPlanning.updateEmployee(id, body),
      users: () => this.etaPlanning.updateEtaUser(id, body),
      materials: () => this.etaPlanning.updateMaterial(id, body),
      articles: () => this.etaPlanning.updateArticle(id, body),
      units: () => this.etaPlanning.updateUnit(id, body),
      tariffCategories: () => this.etaPlanning.updateTariffCategory(id, body),
      tariffs: () => this.etaPlanning.updateTariff(id, body),
    };

    return requests[type]();
  }
}

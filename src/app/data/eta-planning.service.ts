import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  Article,
  Client,
  Employee,
  Eta,
  EtaUserAccount,
  Material,
  MonthStat,
  Tariff,
  TariffCategory,
  TimeEntry,
  TimeEntrySearch,
  Unit,
  WeekStat,
} from './eta-planning.models';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class EtaPlanningService {
  constructor(private readonly api: ApiService) {}

  currentEta(): Observable<Eta> {
    return this.api.get<Eta>('etas/current');
  }

  listClients(): Observable<Client[]> {
    return this.api.get<Client[]>('clients');
  }

  createClient(body: Partial<Client>): Observable<Client> {
    return this.api.post<Client>('clients', body);
  }

  updateClient(id: string, body: Partial<Client>): Observable<Client> {
    return this.api.patch<Client>(`clients/${encodeURIComponent(id)}`, body);
  }

  listEmployees(): Observable<Employee[]> {
    return this.api.get<Employee[]>('employees');
  }

  createEmployee(body: Partial<Employee>): Observable<Employee> {
    return this.api.post<Employee>('employees', body);
  }

  updateEmployee(id: string, body: Partial<Employee>): Observable<Employee> {
    return this.api.patch<Employee>(`employees/${encodeURIComponent(id)}`, body);
  }

  listEtaUsers(): Observable<EtaUserAccount[]> {
    return this.api.get<EtaUserAccount[]>('eta-users');
  }

  createEtaUser(body: any): Observable<EtaUserAccount> {
    return this.api.post<EtaUserAccount>('eta-users', body);
  }

  updateEtaUser(id: string, body: any): Observable<EtaUserAccount> {
    return this.api.patch<EtaUserAccount>(`eta-users/${encodeURIComponent(id)}`, body);
  }

  listMaterials(): Observable<Material[]> {
    return this.api.get<Material[]>('materials');
  }

  createMaterial(body: Partial<Material>): Observable<Material> {
    return this.api.post<Material>('materials', body);
  }

  updateMaterial(id: string, body: Partial<Material>): Observable<Material> {
    return this.api.patch<Material>(`materials/${encodeURIComponent(id)}`, body);
  }

  listArticles(): Observable<Article[]> {
    return this.api.get<Article[]>('articles');
  }

  createArticle(body: Partial<Article>): Observable<Article> {
    return this.api.post<Article>('articles', body);
  }

  updateArticle(id: string, body: Partial<Article>): Observable<Article> {
    return this.api.patch<Article>(`articles/${encodeURIComponent(id)}`, body);
  }

  listUnits(): Observable<Unit[]> {
    return this.api.get<Unit[]>('units');
  }

  createUnit(body: Partial<Unit>): Observable<Unit> {
    return this.api.post<Unit>('units', body);
  }

  updateUnit(id: string, body: Partial<Unit>): Observable<Unit> {
    return this.api.patch<Unit>(`units/${encodeURIComponent(id)}`, body);
  }

  listTariffCategories(): Observable<TariffCategory[]> {
    return this.api.get<TariffCategory[]>('tariffs/categories');
  }

  createTariffCategory(body: Partial<TariffCategory>): Observable<TariffCategory> {
    return this.api.post<TariffCategory>('tariffs/categories', body);
  }

  updateTariffCategory(id: string, body: Partial<TariffCategory>): Observable<TariffCategory> {
    return this.api.patch<TariffCategory>(`tariffs/categories/${encodeURIComponent(id)}`, body);
  }

  listTariffs(articleId?: string): Observable<Tariff[]> {
    return this.api.get<Tariff[]>('tariffs', articleId ? { articleId } : undefined);
  }

  createTariff(body: Partial<Tariff>): Observable<Tariff> {
    return this.api.post<Tariff>('tariffs', body);
  }

  updateTariff(id: string, body: Partial<Tariff>): Observable<Tariff> {
    return this.api.patch<Tariff>(`tariffs/${encodeURIComponent(id)}`, body);
  }

  searchTimeEntries(body: TimeEntrySearch): Observable<TimeEntry[]> {
    return this.api.post<TimeEntry[]>('time-entries/search', body);
  }

  createTimeEntry(body: any): Observable<TimeEntry> {
    return this.api.post<TimeEntry>('time-entries', body);
  }

  updateTimeEntry(id: string, body: any): Observable<TimeEntry> {
    return this.api.patch<TimeEntry>(`time-entries/${encodeURIComponent(id)}`, body);
  }

  deleteTimeEntry(id: string): Observable<TimeEntry> {
    return this.api.delete<TimeEntry>(`time-entries/${encodeURIComponent(id)}`);
  }

  validateTimeEntries(timeEntryIds: string[]): Observable<{ validated: number }> {
    return this.api.post<{ validated: number }>('time-entries/validate', { timeEntryIds });
  }

  statsByWeeks(start: string, end: string, employeeIds?: string[]): Observable<WeekStat[]> {
    return this.api.post<WeekStat[]>('time-entries/stats/weeks', { start, end, employeeIds });
  }

  statsByMonths(start: string, end: string, employeeIds?: string[]): Observable<MonthStat[]> {
    return this.api.post<MonthStat[]>('time-entries/stats/months', { start, end, employeeIds });
  }
}

import { Article, Client, Employee, Eta, EtaUserAccount, Material, Tariff, TariffCategory, Unit } from '../../eta-planning.models';

export interface ReferencesState {
  currentEta: Eta | null;
  clients: Client[];
  employees: Employee[];
  etaUsers: EtaUserAccount[];
  materials: Material[];
  articles: Article[];
  units: Unit[];
  tariffCategories: TariffCategory[];
  tariffs: Tariff[];
  loading: boolean;
}

export const defaultReferencesState: ReferencesState = {
  currentEta: null,
  clients: [],
  employees: [],
  etaUsers: [],
  materials: [],
  articles: [],
  units: [],
  tariffCategories: [],
  tariffs: [],
  loading: false,
};

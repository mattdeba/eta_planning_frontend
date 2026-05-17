import { Article, Client, Employee, Eta, Material, Tariff, TariffCategory, Unit } from '../../eta-planning.models';

export interface ReferencesState {
  currentEta: Eta | null;
  clients: Client[];
  employees: Employee[];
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
  materials: [],
  articles: [],
  units: [],
  tariffCategories: [],
  tariffs: [],
  loading: false,
};

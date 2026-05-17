import { ArticleType } from '../data/eta-planning.models';

export type ViewName = 'dashboard' | 'entries' | 'validation' | 'stats' | 'admin';
export type AdminType = 'clients' | 'employees' | 'materials' | 'articles' | 'units' | 'tariffCategories' | 'tariffs';

export interface SelectOption {
  label: string;
  value: string;
}

export interface NavItem {
  view: ViewName;
  path: string;
  label: string;
  icon: string;
  admin?: boolean;
  validate?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { view: 'dashboard', path: '/dashboard', label: 'Accueil', icon: 'pi pi-home' },
  { view: 'entries', path: '/entries', label: 'Saisies', icon: 'pi pi-calendar-plus' },
  { view: 'validation', path: '/validation', label: 'Validation', icon: 'pi pi-check-square', validate: true },
  { view: 'stats', path: '/stats', label: 'Stats', icon: 'pi pi-chart-bar' },
  { view: 'admin', path: '/admin', label: 'Admin', icon: 'pi pi-cog', admin: true },
];

export const VIEW_TITLES: Record<ViewName, string> = {
  dashboard: 'Accueil',
  entries: 'Saisies',
  validation: 'Validation',
  stats: 'Statistiques',
  admin: 'Administration',
};

export const VALIDATION_OPTIONS: SelectOption[] = [
  { label: 'Toutes', value: 'all' },
  { label: 'A valider', value: 'draft' },
  { label: 'Validees', value: 'validated' },
];

export const ARTICLE_TYPE_OPTIONS: Array<{ label: string; value: ArticleType }> = [
  { label: 'Facturable', value: 'billable' },
  { label: 'Service client', value: 'client_service' },
  { label: 'Travail ETA', value: 'general_work' },
  { label: 'Absence', value: 'absence' },
  { label: 'Maintenance', value: 'maintenance' },
  { label: 'Deplacement', value: 'travel' },
  { label: 'Consommable', value: 'consumable' },
];

export const ADMIN_TABS: Array<{ type: AdminType; label: string; icon: string }> = [
  { type: 'clients', label: 'Clients', icon: 'pi pi-building' },
  { type: 'employees', label: 'Employes', icon: 'pi pi-users' },
  { type: 'materials', label: 'Materiels', icon: 'pi pi-truck' },
  { type: 'articles', label: 'Articles', icon: 'pi pi-tags' },
  { type: 'units', label: 'Unites', icon: 'pi pi-sliders-h' },
  { type: 'tariffCategories', label: 'Categories', icon: 'pi pi-list' },
  { type: 'tariffs', label: 'Tarifs', icon: 'pi pi-euro' },
];

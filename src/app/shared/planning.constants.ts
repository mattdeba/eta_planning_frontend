import { ArticleType } from '../data/eta-planning.models';

export type ViewName = 'dashboard' | 'entries' | 'validation' | 'stats' | 'admin';
export type AdminType = 'clients' | 'employees' | 'users' | 'materials' | 'articles' | 'units' | 'tariffCategories' | 'tariffs';
export type EtaRole = 'owner' | 'admin' | 'employee' | 'material_manager' | 'client_contact';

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
  stats?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { view: 'dashboard', path: '/dashboard', label: 'Accueil', icon: 'pi pi-home' },
  { view: 'entries', path: '/entries', label: 'Saisies', icon: 'pi pi-calendar-plus' },
  { view: 'validation', path: '/validation', label: 'Validation', icon: 'pi pi-check-square', validate: true },
  { view: 'stats', path: '/stats', label: 'Stats', icon: 'pi pi-chart-bar', stats: true },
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

/**
 * Types d'articles proposes comme « Activite » dans les formulaires de
 * saisie (les consommables ont leur propre selecteur, les autres types
 * ne sont pas saisissables comme activite).
 */
export const ACTIVITY_ARTICLE_TYPES: ArticleType[] = ['billable', 'client_service', 'general_work'];

export const ETA_USER_ROLE_OPTIONS: Array<{ label: string; value: 'employee' | 'admin' }> = [
  { label: 'Employe', value: 'employee' },
  { label: 'Admin', value: 'admin' },
];

export const USER_EMPLOYEE_MODE_OPTIONS: Array<{ label: string; value: 'create' | 'link' }> = [
  { label: 'Creer fiche', value: 'create' },
  { label: 'Lier fiche', value: 'link' },
];

export const ADMIN_TABS: Array<{ type: AdminType; label: string; icon: string }> = [
  { type: 'clients', label: 'Clients', icon: 'pi pi-building' },
  { type: 'employees', label: 'Employes', icon: 'pi pi-users' },
  { type: 'users', label: 'Utilisateurs', icon: 'pi pi-id-card' },
  { type: 'materials', label: 'Materiels', icon: 'pi pi-truck' },
  { type: 'articles', label: 'Articles', icon: 'pi pi-tags' },
  { type: 'units', label: 'Unites', icon: 'pi pi-sliders-h' },
  { type: 'tariffCategories', label: 'Categories', icon: 'pi pi-list' },
  { type: 'tariffs', label: 'Tarifs', icon: 'pi pi-euro' },
];

export function isAdminRole(role: EtaRole | null | undefined): boolean {
  return role === 'owner' || role === 'admin';
}

export function canAccessView(view: ViewName, role: EtaRole | null | undefined): boolean {
  if (view === 'dashboard' || view === 'entries') {
    return Boolean(role);
  }

  return isAdminRole(role);
}

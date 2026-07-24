export type ArticleType =
  | 'billable'
  | 'client_service'
  | 'general_work'
  | 'absence'
  | 'maintenance'
  | 'travel'
  | 'consumable';

export interface Eta {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
}

export interface Client {
  id: string;
  etaId: string;
  code: string | null;
  displayName: string;
  contactName: string | null;
  email: string | null;
  phone: string | null;
  notes: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Employee {
  id: string;
  etaId: string;
  userId: string | null;
  code: string | null;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  dailyMinutes: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type EtaUserRole = 'owner' | 'admin' | 'employee' | 'material_manager' | 'client_contact';

export interface EtaUserAccount {
  id: string;
  etaId: string;
  userId: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  role: EtaUserRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  employee: Employee | null;
}

export interface CreateEtaUserAccount {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  employeeId?: string;
}

export interface UpdateEtaUserAccount {
  firstName?: string | null;
  lastName?: string | null;
  role?: 'admin' | 'employee';
  isActive?: boolean;
  employeeId?: string | null;
}

export interface Material {
  id: string;
  etaId: string;
  code: string | null;
  name: string;
  registrationNumber: string | null;
  analyticCode: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Article {
  id: string;
  etaId: string;
  code: string;
  name: string;
  type: ArticleType;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  units?: Unit[];
}

export interface Unit {
  id: string;
  etaId: string;
  code: string;
  label: string;
  isHourUnit: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TariffCategory {
  id: string;
  etaId: string;
  name: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Tariff {
  id: string;
  etaId: string;
  articleId: string;
  unitId: string;
  categoryId: string | null;
  label: string;
  unitPrice: number | null;
  validFrom: string | null;
  validTo: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  article?: Article;
  unit?: Unit;
  category?: TariffCategory | null;
}

export interface TimeEntryMaterial {
  id?: string;
  materialId: string;
  meterStart: number | null;
  meterEnd: number | null;
  material?: Material;
}

export interface TimeEntryQuantity {
  id?: string;
  unitId: string;
  tariffId?: string | null;
  quantity: number;
  unit?: Unit;
  tariff?: Tariff | null;
}

export interface TimeEntryConsumable {
  id?: string;
  materialId: string | null;
  articleId: string;
  tariffId: string | null;
  quantity: number;
  meterStart: number | null;
  meterEnd: number | null;
  material?: Material | null;
  article?: Article;
  tariff?: Tariff | null;
}

export interface TimeEntry {
  id: string;
  etaId: string;
  clientId: string | null;
  employeeId: string;
  articleId: string;
  createdByUserId: string;
  date: string;
  startAt: string | null;
  endAt: string | null;
  comment: string | null;
  personalKm: number;
  personalAmount: number;
  halfDay: boolean;
  validatedAt: string | null;
  validatedByUserId: string | null;
  createdAt: string;
  updatedAt: string;
  client?: Client | null;
  employee?: Employee;
  article?: Article;
  materials?: TimeEntryMaterial[];
  quantities?: TimeEntryQuantity[];
  consumables?: TimeEntryConsumable[];
}

export interface TimeEntrySearch {
  start?: string;
  end?: string;
  clientIds?: string[];
  employeeIds?: string[];
  materialIds?: string[];
  articleIds?: string[];
  isValidated?: boolean;
}

export interface WeekStat {
  year: number;
  week: number;
  weekStart: string;
  weekEnd: string;
  totalMinutes: number;
}

export interface MonthStat {
  month: string;
  personalKm: number;
  personalAmount: number;
  clientWork: number;
  absence: number;
  travel: number;
  maintenance: number;
  etaWork: number;
}

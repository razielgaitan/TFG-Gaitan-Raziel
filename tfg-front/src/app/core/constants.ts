import { UserRole } from './enums/user-role.enum';
export { UserRole } from './enums/user-role.enum';

export const STORAGE_KEYS = {
  TOKEN:         'auth_token',
  REFRESH_TOKEN: 'refresh_token',
  USER:          'auth_user',
  TENANT:        'auth_tenant',
} as const;

export const DIALOG_CONFIGS = {
  SMALL:     { width: '500px', disableClose: true as const, autoFocus: false as const },
  MEDIUM:    { width: '520px', maxWidth: '95vw', disableClose: true as const, autoFocus: false as const },
  LARGE:     { width: '580px', maxWidth: '95vw', disableClose: true as const, autoFocus: false as const },
  DETAIL_SM: { width: '480px', maxWidth: '95vw', autoFocus: false as const },
  DETAIL_MD: { width: '640px', maxHeight: '85vh', autoFocus: false as const },
} as const;

export const ROLE_LABELS: Record<UserRole, string> = {
  [UserRole.DUENO]:          'Dueño',
  [UserRole.ADMINISTRADOR]:  'Administrador',
  [UserRole.JEFE_TALLER]:    'Jefe de Taller',
  [UserRole.ENCARGADO_AREA]: 'Encargado de Área',
  [UserRole.OPERARIO]:       'Operario',
};

export type { NavItem, NavGroup } from './models/nav.model';
import { NavGroup } from './models/nav.model';

export const DUENO_NAV: NavGroup[] = [
  { section: 'PRINCIPAL', items: [
    { route: '/dashboard', icon: 'ti-home', label: 'Inicio' },
  ]},
  { section: 'GESTIÓN', items: [
    { route: '/quotes',      icon: 'ti-file-description', label: 'Presupuestos' },
    { route: '/turnos',      icon: 'ti-calendar-event',   label: 'Turnos' },
    { route: '/work-orders', icon: 'ti-clipboard-list',   label: 'Órdenes de Trabajo' },
    { route: '/spare-parts', icon: 'ti-tool',             label: 'Repuestos' },
  ]},
  { section: 'ADMINISTRACIÓN', items: [
    { route: '/clients',  icon: 'ti-users',      label: 'Clientes' },
    { route: '/vehicles', icon: 'ti-car',         label: 'Vehículos' },
    { route: '/team',     icon: 'ti-user-circle', label: 'Empleados' },
  ]},
  { section: 'SISTEMA', items: [
    { route: '/settings', icon: 'ti-settings', label: 'Configuración' },
  ]},
];

export const ADMIN_NAV: NavGroup[] = [
  { section: 'GESTIÓN', items: [
    { route: '/quotes',      icon: 'ti-file-description', label: 'Presupuestos' },
    { route: '/turnos',      icon: 'ti-calendar-event',   label: 'Turnos' },
    { route: '/work-orders', icon: 'ti-clipboard-list',   label: 'Órdenes de Trabajo' },
    { route: '/spare-parts', icon: 'ti-tool',             label: 'Repuestos' },
  ]},
  { section: 'ADMINISTRACIÓN', items: [
    { route: '/clients',  icon: 'ti-users',      label: 'Clientes' },
    { route: '/vehicles', icon: 'ti-car',         label: 'Vehículos' },
    { route: '/team',     icon: 'ti-user-circle', label: 'Empleados' },
  ]},
  { section: 'SISTEMA', items: [
    { route: '/settings', icon: 'ti-settings', label: 'Configuración' },
  ]},
];

export const SUPERVISOR_NAV: NavGroup[] = [
  { section: 'GESTIÓN', items: [
    { route: '/work-orders', icon: 'ti-clipboard-list', label: 'Órdenes de Trabajo' },
    { route: '/spare-parts', icon: 'ti-tool',           label: 'Repuestos' },
  ]},
];

export const OPERARIO_NAV: NavGroup[] = [
  { section: 'GESTIÓN', items: [
    { route: '/work-orders', icon: 'ti-clipboard-list', label: 'Órdenes de Trabajo' },
  ]},
];

export const NAV_GROUPS: Record<string, NavGroup[]> = {
  [UserRole.DUENO]:          DUENO_NAV,
  [UserRole.ADMINISTRADOR]:  ADMIN_NAV,
  [UserRole.JEFE_TALLER]:    SUPERVISOR_NAV,
  [UserRole.ENCARGADO_AREA]: SUPERVISOR_NAV,
  [UserRole.OPERARIO]:       OPERARIO_NAV,
};

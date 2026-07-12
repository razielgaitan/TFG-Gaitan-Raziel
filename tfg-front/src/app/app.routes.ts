import { Routes } from '@angular/router';
import { LoginComponent } from './features/auth/login/login.component';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import { LayoutComponent } from './core/layout/layout.component';
import { authGuard } from './core/guards/auth.guard';
import { publicGuard } from './core/guards/public.guard';
import { roleGuard } from './core/guards/role.guard';
import { homeRedirectGuard } from './core/guards/home-redirect.guard';
import { WorkOrdersComponent } from './features/work-orders/components/list/work-orders.component';
import { TaskViewComponent } from './features/tasks/components/task-view/task-view.component';
import { ClientTrackingViewComponent } from './features/tracking/components/client-tracking-view/client-tracking-view.component';
import { TeamListComponent } from './features/team/components/team-list/team-list.component';
import { SettingsComponent } from './features/settings/components/settings/settings.component';
import { ForgotPasswordComponent } from './features/auth/forgot-password/forgot-password.component';
import { ResetPasswordComponent } from './features/auth/reset-password/reset-password.component';
import { ChangePasswordComponent } from './features/auth/change-password/change-password.component';
import { ClientsListComponent } from './features/clients/components/clients-list/clients-list.component';
import { UnauthorizedComponent } from './core/pages/unauthorized/unauthorized.component';
import { TurnosListComponent } from './features/turnos/components/turnos-list/turnos-list.component';
import { UserRole } from './core/enums/user-role.enum';
import { VehiclesListComponent } from './features/vehicles/components/vehicles-list/vehicles-list.component';
import { SparePartsListComponent } from './features/spare-parts/components/spare-parts-list/spare-parts-list.component';
import { CreateRepuestoPageComponent } from './features/spare-parts/components/create-repuesto-page/create-repuesto-page.component';
import { EditRepuestoPageComponent } from './features/spare-parts/components/edit-repuesto-page/edit-repuesto-page.component';
import { RepuestoDetailPageComponent } from './features/spare-parts/components/repuesto-detail-page/repuesto-detail-page.component';
import { QuotesListComponent } from './features/quotes/components/quotes-list/quotes-list.component';
import { CreateQuotePageComponent } from './features/quotes/components/create-quote-page/create-quote-page.component';
import { QuoteDetailPageComponent } from './features/quotes/components/quote-detail-page/quote-detail-page.component';
import { CreateWorkOrderPageComponent } from './features/work-orders/components/create-work-order-page/create-work-order-page.component';
import { EditWorkOrderPageComponent } from './features/work-orders/components/edit-work-order-page/edit-work-order-page.component';
import { WorkOrderDetailPageComponent } from './features/work-orders/components/work-order-detail-page/work-order-detail-page.component';

export const routes: Routes = [
  { path: 'login', component: LoginComponent, canActivate: [publicGuard] },
  { path: 'forgot-password', component: ForgotPasswordComponent, canActivate: [publicGuard] },
  { path: 'reset-password', component: ResetPasswordComponent, canActivate: [publicGuard] },
  { path: 'change-password', component: ChangePasswordComponent, canActivate: [authGuard] },
  { path: 'tracking/:id', component: ClientTrackingViewComponent },
  {
    path: '',
    component: LayoutComponent,
    canActivate: [authGuard],
    children: [
      {
        path: 'dashboard',
        component: DashboardComponent,
        canActivate: [roleGuard],
        data: { roles: [UserRole.DUENO] }
      },
      {
        path: 'work-orders/nuevo',
        component: CreateWorkOrderPageComponent,
        canActivate: [roleGuard],
        data: { roles: [UserRole.DUENO, UserRole.ADMINISTRADOR, UserRole.JEFE_TALLER, UserRole.ENCARGADO_AREA] }
      },
      {
        path: 'work-orders/:id/editar',
        component: EditWorkOrderPageComponent,
        canActivate: [roleGuard],
        data: { roles: [UserRole.DUENO, UserRole.ADMINISTRADOR, UserRole.JEFE_TALLER, UserRole.ENCARGADO_AREA] }
      },
      {
        path: 'work-orders/:id',
        component: WorkOrderDetailPageComponent,
        canActivate: [roleGuard],
        data: { roles: [UserRole.DUENO, UserRole.ADMINISTRADOR, UserRole.JEFE_TALLER, UserRole.ENCARGADO_AREA] }
      },
      {
        path: 'work-orders',
        component: WorkOrdersComponent,
        canActivate: [roleGuard],
        data: { roles: [UserRole.DUENO, UserRole.ADMINISTRADOR, UserRole.JEFE_TALLER, UserRole.ENCARGADO_AREA] }
      },
      {
        path: 'team',
        component: TeamListComponent,
        canActivate: [roleGuard],
        data: { roles: [UserRole.DUENO, UserRole.ADMINISTRADOR] }
      },
      {
        path: 'clients',
        component: ClientsListComponent,
        canActivate: [roleGuard],
        data: { roles: [UserRole.DUENO, UserRole.ADMINISTRADOR] }
      },
      {
        path: 'settings',
        component: SettingsComponent,
        canActivate: [roleGuard],
        data: { roles: [UserRole.DUENO, UserRole.ADMINISTRADOR] }
      },
      {
        path: 'vehicles',
        component: VehiclesListComponent,
        canActivate: [roleGuard],
        data: { roles: [UserRole.DUENO, UserRole.ADMINISTRADOR] }
      },
      {
        path: 'spare-parts/nuevo',
        component: CreateRepuestoPageComponent,
        canActivate: [roleGuard],
        data: { roles: [UserRole.DUENO, UserRole.ADMINISTRADOR, UserRole.JEFE_TALLER, UserRole.ENCARGADO_AREA] }
      },
      {
        path: 'spare-parts/:id/editar',
        component: EditRepuestoPageComponent,
        canActivate: [roleGuard],
        data: { roles: [UserRole.DUENO, UserRole.ADMINISTRADOR, UserRole.JEFE_TALLER, UserRole.ENCARGADO_AREA] }
      },
      {
        path: 'spare-parts/:id',
        component: RepuestoDetailPageComponent,
        canActivate: [roleGuard],
        data: { roles: [UserRole.DUENO, UserRole.ADMINISTRADOR, UserRole.JEFE_TALLER, UserRole.ENCARGADO_AREA] }
      },
      {
        path: 'spare-parts',
        component: SparePartsListComponent,
        canActivate: [roleGuard],
        data: { roles: [UserRole.DUENO, UserRole.ADMINISTRADOR, UserRole.JEFE_TALLER, UserRole.ENCARGADO_AREA] }
      },
      {
        path: 'quotes/nuevo',
        component: CreateQuotePageComponent,
        canActivate: [roleGuard],
        data: { roles: [UserRole.DUENO, UserRole.ADMINISTRADOR] }
      },
      {
        path: 'quotes/:id/editar',
        component: CreateQuotePageComponent,
        canActivate: [roleGuard],
        data: { roles: [UserRole.DUENO, UserRole.ADMINISTRADOR] }
      },
      {
        path: 'quotes/:id',
        component: QuoteDetailPageComponent,
        canActivate: [roleGuard],
        data: { roles: [UserRole.DUENO, UserRole.ADMINISTRADOR] }
      },
      {
        path: 'quotes',
        component: QuotesListComponent,
        canActivate: [roleGuard],
        data: { roles: [UserRole.DUENO, UserRole.ADMINISTRADOR] }
      },
      { path: 'unauthorized', component: UnauthorizedComponent, canActivate: [homeRedirectGuard] },
      {
        path: 'turnos',
        component: TurnosListComponent,
        canActivate: [roleGuard],
        data: { roles: [UserRole.DUENO, UserRole.ADMINISTRADOR] }
      },
      { path: '', canActivate: [homeRedirectGuard], component: UnauthorizedComponent }
    ]
  },
  {
    path: 'tasks/:id',
    component: TaskViewComponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: [UserRole.DUENO, UserRole.JEFE_TALLER, UserRole.ENCARGADO_AREA, UserRole.OPERARIO] },
    title: 'Vista de Tarea'
  },
  { path: '**', redirectTo: '/work-orders' }
];
import { Routes } from '@angular/router';
import { inicioGuard, invitadoGuard, rolGuard } from './core/sesion/guards';

export const routes: Routes = [
  { path: '', pathMatch: 'full', canActivate: [inicioGuard], children: [] },
  {
    path: 'acceso',
    canActivate: [invitadoGuard],
    loadComponent: () => import('./features/auth/acceso').then((m) => m.Acceso),
  },
  {
    path: 'registro',
    canActivate: [invitadoGuard],
    loadComponent: () => import('./features/auth/registro').then((m) => m.Registro),
  },
  {
    path: 'administracion/solicitudes',
    canActivate: [rolGuard('administrador')],
    loadComponent: () => import('./features/administracion/solicitudes').then((m) => m.Solicitudes),
  },
  {
    path: 'pacientes',
    canActivate: [rolGuard('geriatra')],
    children: [
      { path: '', loadComponent: () => import('./features/pacientes/lista').then((m) => m.Lista) },
      { path: 'nuevo', loadComponent: () => import('./features/pacientes/nuevo').then((m) => m.Nuevo) },
      { path: ':folioPaciente', loadComponent: () => import('./features/pacientes/detalle').then((m) => m.Detalle) },
    ],
  },
  { path: '**', redirectTo: '' },
];

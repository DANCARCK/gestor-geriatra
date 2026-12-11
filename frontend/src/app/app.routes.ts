import { Routes } from '@angular/router';
import { inicioGuard, invitadoGuard, rolGuard } from './core/sesion/guards';

export const routes: Routes = [
  { path: '', pathMatch: 'full', canActivate: [inicioGuard], children: [] },
  {
    path: 'acceso',
    canActivate: [invitadoGuard],
    loadComponent: () => import('./features/auth/acceso/acceso').then((m) => m.Acceso),
  },
  {
    path: 'registro',
    canActivate: [invitadoGuard],
    loadComponent: () => import('./features/auth/registro/registro').then((m) => m.Registro),
  },
  {
    path: 'administracion/solicitudes',
    canActivate: [rolGuard('administrador')],
    loadComponent: () => import('./features/administracion/solicitudes/solicitudes').then((m) => m.Solicitudes),
  },
  {
    path: 'pacientes',
    canActivate: [rolGuard('geriatra')],
    children: [
      { path: '', loadComponent: () => import('./features/pacientes/lista-pacientes/lista-pacientes').then((m) => m.ListaPacientes) },
      { path: 'nuevo', loadComponent: () => import('./features/pacientes/nuevo-paciente/nuevo-paciente').then((m) => m.NuevoPaciente) },
      { path: ':folioPaciente/informe', loadComponent: () => import('./features/pacientes/informe-paciente/informe-paciente').then((m) => m.InformePaciente) },
      { path: ':folioPaciente', loadComponent: () => import('./features/pacientes/detalle-paciente/detalle-paciente').then((m) => m.DetallePaciente) },
    ],
  },
  { path: '**', redirectTo: '' },
];

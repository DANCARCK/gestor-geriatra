import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Rol } from './sesion.models';
import { SesionService } from './sesion.service';

export function inicioPorRol(rol: Rol): string {
  return rol === 'administrador' ? '/administracion/solicitudes' : '/pacientes';
}

export const inicioGuard: CanActivateFn = () => {
  const usuario = inject(SesionService).usuario();
  const router = inject(Router);
  return router.parseUrl(usuario === null ? '/acceso' : inicioPorRol(usuario.rol));
};

export const invitadoGuard: CanActivateFn = () => {
  const usuario = inject(SesionService).usuario();
  return usuario === null ? true : inject(Router).parseUrl(inicioPorRol(usuario.rol));
};

export function rolGuard(rol: Rol): CanActivateFn {
  return () => {
    const usuario = inject(SesionService).usuario();
    const router = inject(Router);
    if (usuario === null) {
      return router.parseUrl('/acceso');
    }
    return usuario.rol === rol ? true : router.parseUrl('/');
  };
}

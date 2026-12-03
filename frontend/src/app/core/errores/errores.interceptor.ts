import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { SesionService } from '../sesion/sesion.service';

function esConsultaOInicioDeSesion(peticion: HttpRequest<unknown>): boolean {
  return peticion.url === '/api/cuentas/sesion' && (peticion.method === 'POST' || peticion.method === 'GET');
}

export const erroresInterceptor: HttpInterceptorFn = (peticion, siguiente) => {
  const sesion = inject(SesionService);
  const router = inject(Router);
  return siguiente(peticion).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401 && !esConsultaOInicioDeSesion(peticion)) {
        sesion.limpiar();
        void router.navigate(['/acceso']);
      }
      return throwError(() => error);
    }),
  );
};

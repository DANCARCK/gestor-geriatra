import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { switchMap } from 'rxjs';
import { CsrfService } from './csrf.service';

const METODOS_DE_ESCRITURA = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export const csrfInterceptor: HttpInterceptorFn = (peticion, siguiente) => {
  if (!METODOS_DE_ESCRITURA.has(peticion.method) || !peticion.url.startsWith('/api/')) {
    return siguiente(peticion);
  }
  const csrf = inject(CsrfService);
  return csrf.asegurar().pipe(
    switchMap(() => siguiente(peticion.clone({ setHeaders: { 'X-CSRFToken': csrf.token() ?? '' } }))),
  );
};

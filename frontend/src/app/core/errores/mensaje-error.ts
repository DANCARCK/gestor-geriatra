import { HttpErrorResponse } from '@angular/common/http';

const MENSAJE_GENERICO = 'Ocurrió un error inesperado';

export function mensajeDeError(error: unknown): string {
  if (!(error instanceof HttpErrorResponse)) {
    return MENSAJE_GENERICO;
  }
  const msg = error.error?.msg;
  if (typeof msg === 'string' && msg !== '') {
    return msg;
  }
  switch (error.status) {
    case 0:
      return 'No hay conexión con el servidor';
    case 429:
      return 'Demasiados intentos, espera un momento';
    case 502:
    case 503:
      return 'El servicio no está disponible, inténtalo más tarde';
    default:
      return MENSAJE_GENERICO;
  }
}

import { HttpErrorResponse } from '@angular/common/http';
import { mensajeDeError } from './mensaje-error';

function errorHttp(status: number, cuerpo: unknown = null): HttpErrorResponse {
  return new HttpErrorResponse({ status, error: cuerpo });
}

describe('mensajeDeError', () => {
  it('devuelve el msg que manda el backend', () => {
    expect(mensajeDeError(errorHttp(400, { msg: 'email: Inválido' }))).toBe('email: Inválido');
  });

  it('avisa que no hay conexión con estado 0', () => {
    expect(mensajeDeError(errorHttp(0))).toBe('No hay conexión con el servidor');
  });

  it('avisa de demasiados intentos con 429', () => {
    expect(mensajeDeError(errorHttp(429))).toBe('Demasiados intentos, espera un momento');
  });

  it('avisa que el servicio no está disponible con 502 y 503', () => {
    const esperado = 'El servicio no está disponible, inténtalo más tarde';
    expect(mensajeDeError(errorHttp(502))).toBe(esperado);
    expect(mensajeDeError(errorHttp(503))).toBe(esperado);
  });

  it('usa un mensaje genérico para otros estados y para errores que no son HTTP', () => {
    expect(mensajeDeError(errorHttp(500))).toBe('Ocurrió un error inesperado');
    expect(mensajeDeError(new Error('x'))).toBe('Ocurrió un error inesperado');
  });
});

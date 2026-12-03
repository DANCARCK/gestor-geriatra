import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { csrfInterceptor } from '../csrf/csrf.interceptor';
import { UsuarioSesion } from './sesion.models';
import { SesionService } from './sesion.service';

const URL_SESION = '/api/cuentas/sesion';
const URL_CSRF = '/api/cuentas/csrf';
const GERIATRA: UsuarioSesion = { email: 'doc@example.com', rol: 'geriatra', nombre: 'Luis', apellidos: 'Perez' };
const SIN_CONTENIDO = { status: 204, statusText: 'No Content' };

describe('SesionService', () => {
  let sesion: SesionService;
  let controlador: HttpTestingController;

  beforeEach(() => {
    document.cookie = 'csrftoken=inicial; Path=/';
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([csrfInterceptor])), provideHttpClientTesting()],
    });
    sesion = TestBed.inject(SesionService);
    controlador = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    controlador.verify();
    document.cookie = 'csrftoken=; Max-Age=0; Path=/';
  });

  it('restaurar carga el perfil con 200', () => {
    sesion.restaurar().subscribe();
    controlador.expectOne(URL_SESION).flush(GERIATRA);
    expect(sesion.usuario()).toEqual(GERIATRA);
  });

  it('restaurar deja la sesión en null con 401 y no falla', () => {
    let fallo = false;
    sesion.restaurar().subscribe({ error: () => (fallo = true) });
    controlador.expectOne(URL_SESION).flush({ msg: 'No autenticado' }, { status: 401, statusText: 'Unauthorized' });
    expect(sesion.usuario()).toBeNull();
    expect(fallo).toBe(false);
  });

  it('restaurar propaga los errores que no son 401', () => {
    let status = 0;
    sesion.restaurar().subscribe({ error: (e) => (status = e.status) });
    controlador.expectOne(URL_SESION).flush({}, { status: 503, statusText: 'Unavailable' });
    expect(status).toBe(503);
  });

  it('iniciar fija el usuario solo después de renovar el CSRF', () => {
    sesion.iniciar({ email: 'doc@example.com', contrasena: 'x' }).subscribe();

    const login = controlador.expectOne(URL_SESION);
    expect(login.request.method).toBe('POST');
    login.flush(GERIATRA);
    expect(sesion.usuario()).toBeNull();

    controlador.expectOne(URL_CSRF).flush(null, SIN_CONTENIDO);
    expect(sesion.usuario()).toEqual(GERIATRA);
  });

  it('iniciar no fija usuario si las credenciales son incorrectas', () => {
    let status = 0;
    sesion.iniciar({ email: 'a@b.com', contrasena: 'x' }).subscribe({ error: (e) => (status = e.status) });
    controlador.expectOne(URL_SESION).flush({ msg: 'Credenciales incorrectas' }, { status: 401, statusText: 'Unauthorized' });
    expect(status).toBe(401);
    expect(sesion.usuario()).toBeNull();
  });

  it('cerrar limpia la sesión y renueva el CSRF', () => {
    sesion.restaurar().subscribe();
    controlador.expectOne(URL_SESION).flush(GERIATRA);

    sesion.cerrar().subscribe();
    const borrado = controlador.expectOne(URL_SESION);
    expect(borrado.request.method).toBe('DELETE');
    borrado.flush(null, SIN_CONTENIDO);
    controlador.expectOne(URL_CSRF).flush(null, SIN_CONTENIDO);
    expect(sesion.usuario()).toBeNull();
  });
});

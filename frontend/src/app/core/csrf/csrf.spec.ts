import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { CsrfService } from './csrf.service';
import { csrfInterceptor } from './csrf.interceptor';

const URL_CSRF = '/api/cuentas/csrf';

function borrarCookie(): void {
  document.cookie = 'csrftoken=; Max-Age=0; Path=/';
}

describe('CSRF', () => {
  let http: HttpClient;
  let controlador: HttpTestingController;

  beforeEach(() => {
    borrarCookie();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([csrfInterceptor])), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpClient);
    controlador = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    controlador.verify();
    borrarCookie();
  });

  it('asegura la cookie antes de un POST', () => {
    http.post('/api/pacientes', {}).subscribe();

    const peticionToken = controlador.expectOne(URL_CSRF);
    expect(peticionToken.request.method).toBe('GET');
    controlador.expectNone('/api/pacientes');

    document.cookie = 'csrftoken=nuevo123; Path=/';
    peticionToken.flush(null, { status: 204, statusText: 'No Content' });

    const post = controlador.expectOne('/api/pacientes');
    expect(post.request.headers.get('X-CSRFToken')).toBe('nuevo123');
    post.flush({});
  });

  it('no pide el token en un GET', () => {
    http.get('/api/pacientes').subscribe();
    controlador.expectOne('/api/pacientes').flush([]);
    controlador.expectNone(URL_CSRF);
  });

  it('no pide el token si la cookie ya existe y lo manda en la cabecera', () => {
    document.cookie = 'csrftoken=existente456; Path=/';
    http.delete('/api/cuentas/sesion').subscribe();

    controlador.expectNone(URL_CSRF);
    const peticion = controlador.expectOne('/api/cuentas/sesion');
    expect(peticion.request.headers.get('X-CSRFToken')).toBe('existente456');
    peticion.flush(null, { status: 204, statusText: 'No Content' });
  });

  it('no añade la cabecera a las peticiones que no son de la API', () => {
    document.cookie = 'csrftoken=existente456; Path=/';
    http.post('/otra-ruta', {}).subscribe();
    const peticion = controlador.expectOne('/otra-ruta');
    expect(peticion.request.headers.has('X-CSRFToken')).toBe(false);
    peticion.flush({});
  });

  it('renovar siempre llama al endpoint aunque exista la cookie', () => {
    document.cookie = 'csrftoken=existente456; Path=/';
    TestBed.inject(CsrfService).renovar().subscribe();
    controlador.expectOne(URL_CSRF).flush(null, { status: 204, statusText: 'No Content' });
  });

  it('asegurar no llama al endpoint si la cookie existe', () => {
    document.cookie = 'csrftoken=existente456; Path=/';
    let completado = false;
    TestBed.inject(CsrfService)
      .asegurar()
      .subscribe(() => (completado = true));
    controlador.expectNone(URL_CSRF);
    expect(completado).toBe(true);
  });
});

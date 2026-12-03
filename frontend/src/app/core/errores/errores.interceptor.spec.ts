import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { SesionService } from '../sesion/sesion.service';
import { erroresInterceptor } from './errores.interceptor';

describe('erroresInterceptor', () => {
  let http: HttpClient;
  let controlador: HttpTestingController;
  let limpiar: ReturnType<typeof vi.spyOn>;
  let navegar: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([erroresInterceptor])), provideHttpClientTesting(), provideRouter([])],
    });
    http = TestBed.inject(HttpClient);
    controlador = TestBed.inject(HttpTestingController);
    limpiar = vi.spyOn(TestBed.inject(SesionService), 'limpiar');
    navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  });

  afterEach(() => controlador.verify());

  it('un 401 en una ruta protegida limpia la sesión y navega a /acceso', () => {
    let status = 0;
    http.get('/api/pacientes').subscribe({ error: (e) => (status = e.status) });
    controlador.expectOne('/api/pacientes').flush({ msg: 'No autenticado' }, { status: 401, statusText: 'Unauthorized' });
    expect(status).toBe(401);
    expect(limpiar).toHaveBeenCalledTimes(1);
    expect(navegar).toHaveBeenCalledWith(['/acceso']);
  });

  it('un 401 del login no limpia ni navega', () => {
    http.post('/api/cuentas/sesion', {}).subscribe({ error: () => undefined });
    controlador.expectOne('/api/cuentas/sesion').flush({ msg: 'Credenciales incorrectas' }, { status: 401, statusText: 'Unauthorized' });
    expect(limpiar).not.toHaveBeenCalled();
    expect(navegar).not.toHaveBeenCalled();
  });

  it('un 401 de la consulta de sesión al arrancar no navega', () => {
    http.get('/api/cuentas/sesion').subscribe({ error: () => undefined });
    controlador.expectOne('/api/cuentas/sesion').flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(limpiar).not.toHaveBeenCalled();
    expect(navegar).not.toHaveBeenCalled();
  });

  it('un 400 de validación no toca la sesión y el error se propaga', () => {
    let status = 0;
    http.post('/api/pacientes', {}).subscribe({ error: (e) => (status = e.status) });
    controlador.expectOne('/api/pacientes').flush({ msg: 'nombre: Requerido' }, { status: 400, statusText: 'Bad Request' });
    expect(status).toBe(400);
    expect(limpiar).not.toHaveBeenCalled();
    expect(navegar).not.toHaveBeenCalled();
  });
});

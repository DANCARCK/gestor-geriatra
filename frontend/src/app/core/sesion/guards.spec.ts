import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { inicioGuard, inicioPorRol, invitadoGuard, rolGuard } from './guards';
import { UsuarioSesion } from './sesion.models';
import { SesionService } from './sesion.service';

const RUTA = {} as ActivatedRouteSnapshot;
const ESTADO = {} as RouterStateSnapshot;

describe('guards de sesión', () => {
  const usuario = signal<UsuarioSesion | null>(null);

  beforeEach(() => {
    usuario.set(null);
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: SesionService, useValue: { usuario } }],
    });
  });

  function destino(guard: typeof inicioGuard): string | boolean {
    const resultado = TestBed.runInInjectionContext(() => guard(RUTA, ESTADO));
    return resultado instanceof UrlTree ? TestBed.inject(Router).serializeUrl(resultado) : (resultado as boolean);
  }

  it('rolGuard manda a /acceso si no hay sesión', () => {
    expect(destino(rolGuard('geriatra'))).toBe('/acceso');
  });

  it('rolGuard deja pasar al rol correcto', () => {
    usuario.set({ email: 'doc@example.com', rol: 'geriatra' });
    expect(destino(rolGuard('geriatra'))).toBe(true);
  });

  it('rolGuard rechaza al otro rol y lo manda a la raíz', () => {
    usuario.set({ email: 'admin@example.com', rol: 'administrador' });
    expect(destino(rolGuard('geriatra'))).toBe('/');
  });

  it('inicioPorRol devuelve la ruta de cada rol', () => {
    expect(inicioPorRol('administrador')).toBe('/administracion/solicitudes');
    expect(inicioPorRol('geriatra')).toBe('/pacientes');
  });

  it('invitadoGuard deja pasar sin sesión y redirige al inicio del rol con sesión', () => {
    expect(destino(invitadoGuard)).toBe(true);
    usuario.set({ email: 'doc@example.com', rol: 'geriatra' });
    expect(destino(invitadoGuard)).toBe('/pacientes');
  });

  it('inicioGuard manda a /acceso sin sesión y al inicio del rol con sesión', () => {
    expect(destino(inicioGuard)).toBe('/acceso');
    usuario.set({ email: 'admin@example.com', rol: 'administrador' });
    expect(destino(inicioGuard)).toBe('/administracion/solicitudes');
  });
});

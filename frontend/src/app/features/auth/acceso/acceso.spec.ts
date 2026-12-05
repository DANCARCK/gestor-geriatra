import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { SesionService } from '../../../core/sesion/sesion.service';
import { Acceso } from './acceso';

describe('Acceso', () => {
  const iniciar = vi.fn();
  let fixture: ComponentFixture<Acceso>;
  let navegar: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    iniciar.mockReset();
    await TestBed.configureTestingModule({
      imports: [Acceso],
      providers: [provideRouter([]), { provide: SesionService, useValue: { iniciar } }],
    }).compileComponents();
    navegar = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    fixture = TestBed.createComponent(Acceso);
    fixture.detectChanges();
  });

  function escribir(control: string, valor: string): void {
    const campo = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>(`[formControlName="${control}"]`)!;
    campo.value = valor;
    campo.dispatchEvent(new Event('input'));
  }

  function enviar(): void {
    escribir('email', 'doc@example.com');
    escribir('contrasena', 'clave-segura-123');
    (fixture.nativeElement as HTMLElement).querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
  }

  function alerta(): string | undefined {
    return (fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')?.textContent?.trim();
  }

  it('navega al inicio del geriatra tras iniciar sesión', () => {
    iniciar.mockReturnValue(of({ email: 'doc@example.com', rol: 'geriatra' }));
    enviar();
    expect(iniciar).toHaveBeenCalledWith({ email: 'doc@example.com', contrasena: 'clave-segura-123' });
    expect(navegar).toHaveBeenCalledWith('/pacientes');
  });

  it('navega al inicio del administrador', () => {
    iniciar.mockReturnValue(of({ email: 'admin@example.com', rol: 'administrador' }));
    enviar();
    expect(navegar).toHaveBeenCalledWith('/administracion/solicitudes');
  });

  it('muestra el mensaje del backend con 401 y no navega', () => {
    iniciar.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 401, error: { msg: 'Credenciales incorrectas' } })));
    enviar();
    expect(alerta()).toBe('Credenciales incorrectas');
    expect(navegar).not.toHaveBeenCalled();
  });

  it('muestra el aviso de demasiados intentos con 429', () => {
    iniciar.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 429 })));
    enviar();
    expect(alerta()).toBe('Demasiados intentos, espera un momento');
  });

  it('con doble envío manda una sola petición y deshabilita el botón mientras espera', () => {
    iniciar.mockReturnValue(new Subject());
    enviar();
    enviar();
    expect(iniciar).toHaveBeenCalledTimes(1);
    expect((fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button[type="submit"]')!.disabled).toBe(true);
  });

  it('no envía si faltan datos', () => {
    (fixture.nativeElement as HTMLElement).querySelector('form')!.dispatchEvent(new Event('submit'));
    expect(iniciar).not.toHaveBeenCalled();
  });
});

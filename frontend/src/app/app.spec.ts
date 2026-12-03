import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { UsuarioSesion } from './core/sesion/sesion.models';
import { SesionService } from './core/sesion/sesion.service';

describe('App', () => {
  const usuario = signal<UsuarioSesion | null>(null);
  const cerrar = vi.fn();

  beforeEach(async () => {
    usuario.set(null);
    cerrar.mockReset();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: SesionService, useValue: { usuario, cerrar } },
      ],
    }).compileComponents();
  });

  it('no muestra el correo ni el botón de cierre sin sesión', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const html = fixture.nativeElement as HTMLElement;
    expect(html.querySelector('button')).toBeNull();
  });

  it('con sesión muestra el correo y el botón de cerrar sesión', async () => {
    usuario.set({ email: 'doc@example.com', rol: 'geriatra' });
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const html = fixture.nativeElement as HTMLElement;
    expect(html.textContent).toContain('doc@example.com');
    expect(html.querySelector('button')?.textContent).toContain('Cerrar sesión');
  });
});

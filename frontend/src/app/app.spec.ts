import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { UsuarioSesion } from './core/sesion/sesion.models';
import { SesionService } from './core/sesion/sesion.service';

function botonPorTexto(html: HTMLElement, texto: string): HTMLButtonElement | undefined {
  return Array.from(html.querySelectorAll('button')).find((boton) => boton.textContent?.includes(texto));
}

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
    expect(botonPorTexto(html, 'Cerrar sesión')).toBeDefined();
  });

  it('el botón del menú lo contrae y lo expande', async () => {
    usuario.set({ email: 'doc@example.com', rol: 'geriatra' });
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const html = fixture.nativeElement as HTMLElement;
    const shell = html.querySelector('.shell')!;
    const boton = html.querySelector<HTMLButtonElement>('button.control')!;

    expect(shell.classList.contains('colapsado')).toBe(false);
    expect(boton.getAttribute('aria-label')).toBe('Contraer menú');

    boton.click();
    await fixture.whenStable();
    expect(shell.classList.contains('colapsado')).toBe(true);
    expect(boton.getAttribute('aria-label')).toBe('Expandir menú');
    expect(boton.getAttribute('aria-expanded')).toBe('false');

    boton.click();
    await fixture.whenStable();
    expect(shell.classList.contains('colapsado')).toBe(false);
  });

  it('sin nombre muestra el rol como título y no repite el correo', async () => {
    usuario.set({ email: 'admin@example.com', rol: 'administrador' });
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const texto = (fixture.nativeElement as HTMLElement).querySelector('.usuario-texto')!.textContent!;
    expect(texto.match(/admin@example\.com/g)).toHaveLength(1);
    expect(texto).toContain('Administrador');
  });
});

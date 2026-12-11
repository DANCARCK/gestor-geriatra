import { registerLocaleData } from '@angular/common';
import localeEs from '@angular/common/locales/es';
import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MARTA } from '../pacientes.fixture';
import { DatosPaciente } from './datos-paciente';

registerLocaleData(localeEs);

describe('DatosPaciente', () => {
  async function crear() {
    await TestBed.configureTestingModule({
      imports: [DatosPaciente],
      providers: [{ provide: LOCALE_ID, useValue: 'es' }],
    }).compileComponents();
    const fixture = TestBed.createComponent(DatosPaciente);
    fixture.componentRef.setInput('paciente', MARTA);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('muestra folio, género, fecha de nacimiento y edad en ese orden de lectura', async () => {
    const html = await crear();
    const contenedor = html.querySelector('.datos-paciente')!;
    const datos = Array.from(contenedor.children);
    expect(datos.map((dato) => dato.tagName)).toEqual(['SPAN', 'SPAN', 'SPAN', 'SPAN']);
    expect(datos.map((dato) => dato.textContent!.replace(/\s+/g, ' ').trim())).toEqual([
      'Folio: GMSMARTA00001',
      'Género: femenino',
      'Fecha de nacimiento: 2 de marzo de 1950',
      'Edad: 76 años',
    ]);
  });

  it('el folio va en negrita para poder partirlo en pantallas estrechas', async () => {
    const html = await crear();
    expect(html.querySelector('.datos-paciente span:first-child strong')!.textContent).toBe('GMSMARTA00001');
  });
});

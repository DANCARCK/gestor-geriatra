import { coincide } from './busqueda';

describe('coincide', () => {
  it('una búsqueda vacía coincide con todo', () => {
    expect(coincide('', 'Marta Ruiz')).toBe(true);
    expect(coincide('   ', 'Marta Ruiz')).toBe(true);
  });

  it('ignora mayúsculas y acentos', () => {
    expect(coincide('JOSE', 'José Pérez')).toBe(true);
    expect(coincide('perez', 'José Pérez')).toBe(true);
    expect(coincide('José', 'jose perez')).toBe(true);
  });

  it('exige todas las palabras, sin importar el orden ni el campo', () => {
    expect(coincide('ruiz marta', 'Marta', 'Ruiz Prueba')).toBe(true);
    expect(coincide('marta lopez', 'Marta', 'Ruiz Prueba')).toBe(false);
  });

  it('encuentra por un fragmento del folio', () => {
    expect(coincide('r6we3', 'Marta', 'Ruiz', 'GMSR6WE3TRWA54J')).toBe(true);
    expect(coincide('zzzz', 'Marta', 'Ruiz', 'GMSR6WE3TRWA54J')).toBe(false);
  });
});

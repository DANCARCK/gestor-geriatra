import { iniciales } from './iniciales';

describe('iniciales', () => {
  it('toma la inicial de las dos primeras partes en mayúscula', () => {
    expect(iniciales('luis', 'Perez Prueba')).toBe('LP');
  });

  it('ignora partes vacías o indefinidas', () => {
    expect(iniciales(undefined, '  ', 'marta', 'ruiz')).toBe('MR');
  });

  it('con una sola parte devuelve una sola inicial', () => {
    expect(iniciales('admin@example.com')).toBe('A');
  });

  it('sin partes devuelve cadena vacía', () => {
    expect(iniciales()).toBe('');
  });
});

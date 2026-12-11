import { FilaHistorial } from '../informes.service';
import { descripcionDeFila, diferenciaConAnterior, formatearDiferencia, formatearResultado } from './resumen-informe';

const fila = (parcial: Partial<FilaHistorial>): FilaHistorial => ({
  idTest: 1,
  fechaCreacion: '2026-12-01',
  ...parcial,
});

describe('formatearResultado', () => {
  it('muestra el resultado solo o sobre la puntuación máxima', () => {
    expect(formatearResultado(fila({ resultado: 5 }))).toBe('5');
    expect(formatearResultado(fila({ resultado: 5, puntuacionMax: 8 }))).toBe('5/8');
  });

  it('muestra un guion cuando no hay resultado', () => {
    expect(formatearResultado(fila({ resultado: null }))).toBe('—');
    expect(formatearResultado(fila({}))).toBe('—');
  });

  it('conserva el cero como resultado válido', () => {
    expect(formatearResultado(fila({ resultado: 0, puntuacionMax: 6 }))).toBe('0/6');
  });
});

describe('diferenciaConAnterior', () => {
  it('resta el registro anterior al más reciente', () => {
    expect(diferenciaConAnterior([fila({ resultado: 7 }), fila({ resultado: 5 })])).toBe(2);
  });

  it('es nula con menos de dos filas', () => {
    expect(diferenciaConAnterior([fila({ resultado: 7 })])).toBeNull();
    expect(diferenciaConAnterior([])).toBeNull();
  });

  it('es nula si algún resultado no es número', () => {
    expect(diferenciaConAnterior([fila({ resultado: null }), fila({ resultado: 5 })])).toBeNull();
    expect(diferenciaConAnterior([fila({ resultado: 7 }), fila({})])).toBeNull();
  });
});

describe('formatearDiferencia', () => {
  it('lleva signo explícito', () => {
    expect(formatearDiferencia(2)).toBe('+2');
    expect(formatearDiferencia(-1)).toBe('−1');
    expect(formatearDiferencia(0)).toBe('0');
  });

  it('muestra un guion si no hay diferencia calculable', () => {
    expect(formatearDiferencia(null)).toBe('—');
  });
});

describe('descripcionDeFila', () => {
  it('une la interpretación con la calificación o la categoría', () => {
    expect(descripcionDeFila(fila({ interpretacion: 'Dependencia', calificacion: 'B' }))).toBe('Dependencia · B');
    expect(descripcionDeFila(fila({ interpretacion: 'Riesgo', categoria: 'Alto' }))).toBe('Riesgo · Alto');
  });

  it('usa solo lo que exista', () => {
    expect(descripcionDeFila(fila({ interpretacion: 'Independiente' }))).toBe('Independiente');
    expect(descripcionDeFila(fila({ calificacion: 'A' }))).toBe('A');
  });

  it('muestra un guion cuando no hay nada', () => {
    expect(descripcionDeFila(fila({}))).toBe('—');
    expect(descripcionDeFila(fila({ interpretacion: null, calificacion: '' }))).toBe('—');
  });
});

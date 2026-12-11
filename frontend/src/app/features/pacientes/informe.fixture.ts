import { Informe } from './informes.service';
import { MARTA } from './pacientes.fixture';

export const INFORME: Informe = {
  generadoEn: '2026-12-11T15:30:00Z',
  paciente: MARTA,
  geriatra: {
    folioGeriatra: 'GMSGERIATRA01',
    nombre: 'Luis',
    apellidos: 'Herrera',
    cedulaProfesional: '1234567',
  },
  tests: [
    {
      tipoTest: 'katz',
      nombre: 'Índice de Katz',
      estado: 'con_registros',
      tieneRegistros: true,
      error: null,
      historial: [
        { idTest: 3, fechaCreacion: '2026-12-01', resultado: 6, puntuacionMax: 6, calificacion: 'A', interpretacion: 'Independiente' },
        { idTest: 2, fechaCreacion: '2026-09-01', resultado: 5, puntuacionMax: 6, calificacion: 'B', interpretacion: 'Dependencia leve' },
        { idTest: 1, fechaCreacion: '2026-06-01', resultado: 4, puntuacionMax: 6, calificacion: 'C', interpretacion: 'Dependencia moderada' },
      ],
    },
    {
      tipoTest: 'lawton',
      nombre: 'Escala de Lawton',
      estado: 'sin_registros',
      tieneRegistros: false,
      error: null,
      historial: [],
    },
    {
      tipoTest: 'mmse',
      nombre: 'Mini-Mental (MMSE)',
      estado: 'no_disponible',
      tieneRegistros: null,
      error: { code: 'SERVICIO_NO_DISPONIBLE', message: 'El servicio no responde' },
      historial: [],
    },
  ],
};

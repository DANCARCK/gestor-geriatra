import { TipoTest } from './tests.service';

export interface Evaluacion {
  tipo: TipoTest;
  nombre: string;
  descripcion: string;
}

export const EVALUACIONES: readonly Evaluacion[] = [
  { tipo: 'katz', nombre: 'Katz', descripcion: 'Actividades básicas de la vida diaria' },
  { tipo: 'lawton', nombre: 'Lawton', descripcion: 'Actividades instrumentales de la vida diaria' },
  { tipo: 'sppb', nombre: 'SPPB', descripcion: 'Equilibrio, marcha y fuerza de piernas' },
  { tipo: 'minicog', nombre: 'MiniCog', descripcion: 'Tamizaje breve de deterioro cognitivo' },
  { tipo: 'mmse', nombre: 'MMSE', descripcion: 'Evaluación cognitiva Mini-Mental' },
];

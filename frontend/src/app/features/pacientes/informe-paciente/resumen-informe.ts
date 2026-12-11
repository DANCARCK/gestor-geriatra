import { FilaHistorial } from '../informes.service';

const SIN_DATO = '—';
const MENOS = '−';

const hayValor = (valor: number | null | undefined): valor is number => typeof valor === 'number';

export function formatearResultado(fila: FilaHistorial): string {
  if (!hayValor(fila.resultado)) {
    return SIN_DATO;
  }
  return hayValor(fila.puntuacionMax) ? `${fila.resultado}/${fila.puntuacionMax}` : `${fila.resultado}`;
}

export function diferenciaConAnterior(historial: readonly FilaHistorial[]): number | null {
  if (historial.length < 2) {
    return null;
  }
  const [reciente, anterior] = historial;
  if (!hayValor(reciente.resultado) || !hayValor(anterior.resultado)) {
    return null;
  }
  return reciente.resultado - anterior.resultado;
}

export function formatearDiferencia(valor: number | null): string {
  if (valor === null) {
    return SIN_DATO;
  }
  if (valor > 0) {
    return `+${valor}`;
  }
  return valor < 0 ? `${MENOS}${Math.abs(valor)}` : '0';
}

export function descripcionDeFila(fila: FilaHistorial): string {
  const partes = [fila.interpretacion, fila.calificacion, fila.categoria].filter(
    (parte): parte is string => typeof parte === 'string' && parte.trim() !== '',
  );
  return partes.length > 0 ? partes.join(' · ') : SIN_DATO;
}

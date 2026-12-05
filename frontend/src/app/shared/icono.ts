import { Component, computed, input } from '@angular/core';
import {
  LucideChevronLeft,
  LucideChevronRight,
  LucideCircleAlert,
  LucideCircleCheck,
  LucideClipboardCheck,
  LucideChartLine,
  LucideCircleUserRound,
  LucideDynamicIcon,
  LucideFileText,
  LucideLogOut,
  LucideMaximize2,
  LucideMinimize2,
  LucidePlus,
  LucideSearch,
  LucideUsers,
} from '@lucide/angular';

const ICONOS = {
  pacientes: LucideUsers.icon,
  solicitudes: LucideClipboardCheck.icon,
  mas: LucidePlus.icon,
  minimizar: LucideMinimize2.icon,
  maximizar: LucideMaximize2.icon,
  chevron: LucideChevronRight.icon,
  volver: LucideChevronLeft.icon,
  salir: LucideLogOut.icon,
  alerta: LucideCircleAlert.icon,
  exito: LucideCircleCheck.icon,
  buscar: LucideSearch.icon,
  usuario: LucideCircleUserRound.icon,
  archivo: LucideFileText.icon,
  grafica: LucideChartLine.icon,
} as const;

export type NombreIcono = keyof typeof ICONOS;

@Component({
  selector: 'app-icono',
  imports: [LucideDynamicIcon],
  host: { style: 'display: inline-flex' },
  template: `<svg [lucideIcon]="icono()" [size]="tamano()" [strokeWidth]="1.75" />`,
})
export class Icono {
  readonly nombre = input.required<NombreIcono>();
  readonly tamano = input(20);

  protected readonly icono = computed(() => ICONOS[this.nombre()]);
}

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
  LucidePanelLeftClose,
  LucidePanelLeftOpen,
  LucideMaximize2,
  LucideMinimize2,
  LucidePlus,
  LucidePrinter,
  LucideRefreshCw,
  LucideSearch,
  LucideUsers,
} from '@lucide/angular';

const ICONOS = {
  pacientes: LucideUsers.icon,
  solicitudes: LucideClipboardCheck.icon,
  mas: LucidePlus.icon,
  minimizar: LucidePanelLeftClose.icon,
  maximizar: LucidePanelLeftOpen.icon,
  chevron: LucideChevronRight.icon,
  volver: LucideChevronLeft.icon,
  salir: LucideLogOut.icon,
  alerta: LucideCircleAlert.icon,
  exito: LucideCircleCheck.icon,
  buscar: LucideSearch.icon,
  usuario: LucideCircleUserRound.icon,
  archivo: LucideFileText.icon,
  grafica: LucideChartLine.icon,
  imprimir: LucidePrinter.icon,
  actualizar: LucideRefreshCw.icon,
} as const;

export type NombreIcono = keyof typeof ICONOS;

@Component({
  selector: 'app-icono',
  imports: [LucideDynamicIcon],
  host: { style: 'display: inline-flex' },
  templateUrl: './icono.html',
})
export class Icono {
  readonly nombre = input.required<NombreIcono>();
  readonly tamano = input(20);

  protected readonly icono = computed(() => ICONOS[this.nombre()]);
}

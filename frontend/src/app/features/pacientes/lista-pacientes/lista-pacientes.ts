import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { mensajeDeError } from '../../../core/errores/mensaje-error';
import { Alerta } from '../../../shared/alerta/alerta';
import { Buscador } from '../../../shared/buscador/buscador';
import { Encabezado } from '../../../shared/encabezado/encabezado';
import { EstadoVacio } from '../../../shared/estado-vacio/estado-vacio';
import { Icono } from '../../../shared/icono/icono';
import { coincide } from '../../../shared/utilidades/busqueda';
import { FilaPaciente } from '../fila-paciente/fila-paciente';
import { Paciente, PacientesService } from '../pacientes.service';

@Component({
  selector: 'app-lista-pacientes',
  imports: [RouterLink, Alerta, Buscador, Encabezado, EstadoVacio, FilaPaciente, Icono],
  templateUrl: './lista-pacientes.html',
})
export class ListaPacientes implements OnInit {
  private readonly servicio = inject(PacientesService);

  protected readonly pacientes = signal<Paciente[]>([]);
  protected readonly cargado = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly busqueda = signal('');
  protected readonly visibles = computed(() =>
    this.pacientes().filter((paciente) => coincide(this.busqueda(), paciente.nombre, paciente.apellidos, paciente.folioPaciente)),
  );
  protected readonly resumen = computed(() => {
    const total = this.pacientes().length;
    if (!this.cargado()) {
      return '';
    }
    return total === 1 ? '1 paciente registrado' : `${total} pacientes registrados`;
  });

  ngOnInit(): void {
    this.servicio.listar().subscribe({
      next: (pacientes) => {
        this.pacientes.set(pacientes);
        this.cargado.set(true);
      },
      error: (error: unknown) => this.error.set(mensajeDeError(error)),
    });
  }
}

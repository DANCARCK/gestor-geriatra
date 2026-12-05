import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Avatar } from '../../../shared/avatar/avatar';
import { Icono } from '../../../shared/icono/icono';
import { iniciales } from '../../../shared/utilidades/iniciales';
import { Paciente } from '../pacientes.service';

@Component({
  selector: 'app-fila-paciente',
  imports: [RouterLink, Avatar, Icono],
  host: { style: 'display: block' },
  templateUrl: './fila-paciente.html',
})
export class FilaPaciente {
  readonly paciente = input.required<Paciente>();

  protected readonly siglas = computed(() => iniciales(this.paciente().nombre, this.paciente().apellidos));
}

import { DatePipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { Paciente } from '../pacientes.service';

@Component({
  selector: 'app-datos-paciente',
  imports: [DatePipe],
  templateUrl: './datos-paciente.html',
  styleUrl: './datos-paciente.css',
})
export class DatosPaciente {
  readonly paciente = input.required<Paciente>();
}

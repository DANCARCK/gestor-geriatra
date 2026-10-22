import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { IndiceKATZComponent } from './screens/indice-katz/indice-katz.component';
import { LoginScreenComponent } from './screens/login-screen/login-screen.component';
import { HomeScreenComponent } from './screens/home-screen/home-screen.component';
import { IndiceLawtonComponent } from './screens/indice-lawton/indice-lawton.component';
import { LawtonScreenComponent } from './screens/lawton-screen/lawton-screen.component';
import { HistoricoKatzComponent } from './partials/historico-katz/historico-katz.component';
import { HistoricoLawtonComponent } from './partials/historico-lawton/historico-lawton.component';
import { RegistroGeriatraComponent } from './screens/registro-geriatra/registro-geriatra.component';
import { RegistroPacienteComponent } from './screens/registro-paciente/registro-paciente.component';
import { InformeGeriatricoComponent } from './screens/informe-geriatrico/informe-geriatrico.component';

const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full'},
  { path: 'login', component: LoginScreenComponent, pathMatch: 'full'},
  { path: 'registro-geriatra', component: RegistroGeriatraComponent, pathMatch: 'full'},
  { path: 'registro-geriatra/:idGeriatra', component: RegistroGeriatraComponent, pathMatch: 'full'},
  { path: 'registro-paciente', component: RegistroPacienteComponent, pathMatch: 'full'},
  { path: 'registro-paciente/:idPaciente', component: RegistroPacienteComponent, pathMatch: 'full'},
  { path: 'home', component: HomeScreenComponent, pathMatch: 'full'},
  { path: 'historico-Katz/:idPaciente', component: HistoricoKatzComponent, pathMatch: 'full'},
  { path: 'historico-Lawton/:idPaciente', component: HistoricoLawtonComponent, pathMatch: 'full'},
  { path: 'indice-Lawton', component: LawtonScreenComponent, pathMatch: 'full'},
  { path: 'indice-Katz/:idPaciente', component: IndiceKATZComponent, pathMatch: 'full'},
  { path: 'indice-Lawton/:idPaciente', component: IndiceLawtonComponent, pathMatch: 'full'},

  // ⭐ AQUI AGREGAMOS TU NUEVO INFORME GERIÁTRICO
  { path: 'informe-geriatrico/:idPaciente', component: InformeGeriatricoComponent, pathMatch: 'full'},

  { path: '**', redirectTo: 'login', pathMatch: 'full'},
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }

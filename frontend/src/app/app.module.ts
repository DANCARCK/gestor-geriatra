import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BrowserModule } from '@angular/platform-browser';

import { HttpClientModule, HTTP_INTERCEPTORS} from '@angular/common/http';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ToastrModule } from 'ngx-toastr';
import { NgChartsModule } from 'ng2-charts';

import {MatRadioModule} from '@angular/material/radio';
import {MatInputModule} from '@angular/material/input';
import {MatButtonModule} from '@angular/material/button';
import {MatIconModule} from '@angular/material/icon';
import {MatDatepickerModule} from '@angular/material/datepicker';
import {MatNativeDateModule} from '@angular/material/core';
import {MatTableModule} from '@angular/material/table';
import {MatPaginatorModule} from '@angular/material/paginator';
import {MatSelectModule} from '@angular/material/select';
import {MatCheckboxModule} from '@angular/material/checkbox';


import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { HomeScreenComponent } from './screens/home-screen/home-screen.component';
import { IndiceKATZComponent } from './screens/indice-katz/indice-katz.component';
import { LoginScreenComponent } from './screens/login-screen/login-screen.component';
import { NavbarComponent } from './partials/navbar/navbar.component';
import { NuevoIndiceComponent } from './modals/indice-katz/nuevo-indice/nuevo-indice.component';
import { FolioIndiceComponent } from './modals/indice-katz/folio-indice/folio-indice.component';
import { ResultadoIndiceComponent } from './modals/indice-katz/resultado-indice/resultado-indice.component';
import { MatDialogModule } from '@angular/material/dialog';
import { IndiceLawtonComponent } from './screens/indice-lawton/indice-lawton.component';
import { FolioIndiceLawtonComponent } from './modals/indice-lawton/folio-indice-lawton/folio-indice-lawton.component';
import { NuevoIndiceLawtonComponent } from './modals/indice-lawton/nuevo-indice-lawton/nuevo-indice-lawton.component';
import { ResultadoIndiceLawtonComponent } from './modals/indice-lawton/resultado-indice-lawton/resultado-indice-lawton.component';
import { GenerarKatzComponent } from './partials/generar-katz/generar-katz.component';
import { GenerarLawtonComponent } from './partials/generar-lawton/generar-lawton.component';
import { HistorialComponent } from './modals/indice-katz/historial/historial.component';
import { HistorialLawtonComponent } from './modals/indice-lawton/historial-lawton/historial-lawton.component';
import { LawtonScreenComponent } from './screens/lawton-screen/lawton-screen.component';
import { HistoricoKatzComponent } from './partials/historico-katz/historico-katz.component';
import { HistoricoLawtonComponent } from './partials/historico-lawton/historico-lawton.component';
import { RegistroGeriatraComponent } from './screens/registro-geriatra/registro-geriatra.component';
import { RegistroPacienteComponent } from './screens/registro-paciente/registro-paciente.component';
import { SpinnerComponent } from './partials/spinner/spinner.component';
import { AddTokenInterceptor } from './utils/add-token.interceptor';
import { InformeGeriatricoComponent } from './screens/informe-geriatrico/informe-geriatrico.component';


@NgModule({
  declarations: [
    AppComponent,
    HomeScreenComponent,
    IndiceKATZComponent,
    LoginScreenComponent,
    ResultadoIndiceComponent,
    NavbarComponent,
    NuevoIndiceComponent,
    FolioIndiceComponent,
    IndiceLawtonComponent,
    FolioIndiceLawtonComponent,
    NuevoIndiceLawtonComponent,
    ResultadoIndiceLawtonComponent,
    GenerarKatzComponent,
    GenerarLawtonComponent,
    HistorialComponent,
    HistorialLawtonComponent,
    LawtonScreenComponent,
    HistoricoKatzComponent,
    HistoricoLawtonComponent,
    RegistroGeriatraComponent,
    RegistroPacienteComponent,
    SpinnerComponent,
    InformeGeriatricoComponent,
  ],
  imports: [
    AppRoutingModule,
    BrowserModule,

    BrowserAnimationsModule,
    HttpClientModule,
    FormsModule,
    MatDialogModule,
    MatRadioModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatTableModule,
    MatPaginatorModule,
    MatCheckboxModule,
    MatSelectModule,
    ReactiveFormsModule,
    ToastrModule.forRoot({
      timeOut: 3000,
      positionClass: 'toast-bottom-right',
      preventDuplicates: true,
    }),
    CommonModule,
    NgChartsModule,
  ],
  providers: [
    { provide: HTTP_INTERCEPTORS, useClass: AddTokenInterceptor, multi: true}
  ],
  bootstrap: [AppComponent]
})
export class AppModule { }

import { provideRouter, Routes } from '@angular/router';
import { PersonalListComponent } from './personal/personal-list/personal-list.component';
import { CreatePersonalComponent } from './personal/create-personal/create-personal.component';
import { EditPersonalComponent } from './personal/edit-personal/edit-personal.component';
import { BancoTareasListComponent } from './banco-tareas/banco-tareas-list/banco-tareas-list.component';
import { HorasHombreListComponent } from './horas-hombre/horas-hombre-list/horas-hombre-list.component';
import { EditHorasHombreComponent } from './horas-hombre/edit-horas-hombre/edit-horas-hombre.component';
import { CreateHorasHombreComponent } from './horashombre/create-horas-hombre/create-horas-hombre.component';
import { HomeComponent } from './principal/home/home.component';
import { ResumenHorasHombreComponent } from './resumenes/resumen-horas-hombre/resumen-horas-hombre.component';
import { ReporteDetalladoHhComponent } from './reportes/reporte-detallado-hh/reporte-detallado-hh.component';
import { PersonalDetailComponent } from './personal/personal-detail/personal-detail.component';
import { LoginComponent } from './login/login.component';
import { ChangePasswordComponent } from './change-password/change-password.component';
import { authGuard } from './guards/auth.guard';


export const routes: Routes = [
     // Rutas públicas (sin guard)
     { path: 'login', component: LoginComponent },
     { path: '', redirectTo: '/login', pathMatch: 'full' },

     // Rutas protegidas (requieren sesión activa)
     { path: 'home', component: HomeComponent, canActivate: [authGuard] },
     { path: 'personal', component: PersonalListComponent, canActivate: [authGuard] },
     { path: 'personaldetalle', component: PersonalDetailComponent, canActivate: [authGuard] },
     { path: 'bancotareas', component: BancoTareasListComponent, canActivate: [authGuard] },
     { path: 'horashombre', component: HorasHombreListComponent, canActivate: [authGuard] },
     { path: 'resumenhorashombre', component: ResumenHorasHombreComponent, canActivate: [authGuard] },
     { path: 'reportehorashombre', component: ReporteDetalladoHhComponent, canActivate: [authGuard] },
     { path: 'edit/:id', component: EditPersonalComponent, canActivate: [authGuard] },
     { path: 'edithorashombre/:id', component: EditHorasHombreComponent, canActivate: [authGuard] },
     { path: 'addhorashombre', component: CreateHorasHombreComponent, canActivate: [authGuard] },
     { path: 'add', component: CreatePersonalComponent, canActivate: [authGuard] },
     { path: 'cambiar-password', component: ChangePasswordComponent, canActivate: [authGuard] },
];

export const appRoutingProviders = [

    provideRouter(routes)
];


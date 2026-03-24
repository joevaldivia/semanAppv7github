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
import { PersonalDetailComponent } from './personal/personal-detail/personal-detail.component';
import { LoginComponent } from './login/login.component';


export const routes: Routes = [
     { path: 'personal', component: PersonalListComponent },
      { path: 'login', component: LoginComponent },
     { path: 'bancotareas', component: BancoTareasListComponent },
     { path: 'horashombre', component: HorasHombreListComponent },
     { path: 'resumenhorashombre', component: ResumenHorasHombreComponent },
     { path: 'personaldetalle', component: PersonalDetailComponent },
     { path: 'home', component: HomeComponent },
     { path: '', redirectTo: '/home', pathMatch: 'full' },
     { path: 'edit/:id', component: EditPersonalComponent }, 
     { path: 'edithorashombre/:id', component: EditHorasHombreComponent }, 
     { path: 'addhorashombre', component: CreateHorasHombreComponent },
     { path: 'add', component: CreatePersonalComponent },
   
];

export const appRoutingProviders = [

    provideRouter(routes)
];


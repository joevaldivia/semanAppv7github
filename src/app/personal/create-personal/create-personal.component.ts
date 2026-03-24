import { Component } from '@angular/core';
import { CommonModule } from '@angular/common'; // <-- AGREGAR ESTO
import { Personal } from '../personal';
import { PersonalService } from '../personal.service';
import { FormGroup, FormControl,FormsModule } from '@angular/forms';
import { RouterOutlet } from '@angular/router';
import { RouterLink } from '@angular/router';
import { Workshop } from '../../models/workshop';
import { WorkshopService } from '../../services/workshop.service';

@Component({
  selector: 'app-create-personal',
  standalone: true,
  imports: [FormsModule, CommonModule],
  templateUrl: './create-personal.component.html',
  styleUrl: './create-personal.component.css'
})
export class CreatePersonalComponent {
  personal: Personal = new Personal();
  submitted = false;
  workshops: Workshop[] = []; // Array para almacenar los workshops
  loading = false; // nuevo: para mostrar un spinner o deshabilitar el botón
  errorMessage = ''; // nuevo: para mostrar errores
  constructor(private personalService: PersonalService,
              private workshopService: WorkshopService ) { }

  ngOnInit() {
    this.loadWorkshops();
  }

  newPersonal(): void {
    this.submitted = false;
    this.personal = new Personal();
      this.errorMessage = '';
  }

  save() {
    this.loading = true;
    this.errorMessage = '';
    this.personalService.createPersonal(this.personal)
    //  .subscribe(data => console.log(data), error => console.log(error));
    //this.personal = new Personal();
    // 02-12-2025 Prueba de nuevo codigo
     .subscribe({
        next: (data) => {
          console.log(data);
          this.loading = false;
          this.submitted = true; // solo después de éxito
          // Opcional: redirigir a la lista después de un tiempo
          // setTimeout(() => this.router.navigate(['/personal']), 2000);
        },
        error: (error) => {
          console.log(error);
          this.loading = false;
          this.errorMessage = 'Error al guardar el personal. Por favor, intente nuevamente.';
          // Si quieres más detalles: this.errorMessage = error.message;
        }
      });
  }

  onSubmit() {
    this.submitted = true;
    this.save();
  }

  loadWorkshops(): void {
  this.workshopService.getWorkshops().subscribe({
    next: (data) => {
      console.log('Datos recibidos de workshops:', data);
      console.log('Primer elemento:', data[0]);
      console.log('Propiedades del primer elemento:', Object.keys(data[0]));
      
      this.workshops = data;
    },
    error: (error) => {
      console.error('Error:', error);
    }
  });
}
}
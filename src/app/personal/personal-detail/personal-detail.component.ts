import { Component } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { PersonalService } from '../personal.service';
import { HorashombreService } from '../../services/horashombre.service';

@Component({
  selector: 'app-personal-detail',
  standalone: true,
  imports: [],
  templateUrl: './personal-detail.component.html',
  styleUrl: './personal-detail.component.css'
})
export class PersonalDetailComponent {

  persona: any;
  estadisticas: any;
  isLoading = false;
  personaId!: number;

  // Para gráficos o datos detallados
  trabajosPorTaller!: number;
  horasPorSemana: any[] = [];


   constructor(
    private route: ActivatedRoute,
    private router: Router,
    private personaService: PersonalService,
    private horasHombreService: HorashombreService
  ) {
    
  }


  ngOnInit() {

    const idParam = this.route.snapshot.paramMap.get('id');
    
    if (!idParam) {
      console.error('ID no encontrado en la ruta');
      this.router.navigate(['/personas']);
      return;
    }
    
    // Convertir string a number
    const id = Number(idParam);
    
    // Verificar que la conversión fue exitosa
    if (isNaN(id)) {
      console.error('ID no es un número válido:', idParam);
      this.router.navigate(['/personas']);
      return;
    }
    
    this.personaId = id;


    this.cargarDatos();

     // Validación opcional para desarrollo
    if (!this.personaId) {
      console.error('No se encontró ID en la ruta');
      this.router.navigate(['/personas']);
    }
  }

  cargarDatos() {
    this.isLoading = true;
    
    // Cargar datos de la persona
    this.personaService.getPersonalById(this.personaId).subscribe({
      next: (persona) => {
        this.persona = persona;
        this.cargarEstadisticas();
      },
      error: (error) => {
        console.error('Error cargando persona:', error);
        this.isLoading = false;
      }
    });
  }

   cargarEstadisticas() {
    this.horasHombreService.getEstadisticasPorPersona(this.personaId).subscribe({
      next: (estadisticas) => {
        this.estadisticas = estadisticas;
        this.trabajosPorTaller = estadisticas.trabajosPorTaller;
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error cargando estadísticas:', error);
        this.isLoading = false;
      }
    });
  }

  volverALista() {
    this.router.navigate(['/personal']);
  }
}

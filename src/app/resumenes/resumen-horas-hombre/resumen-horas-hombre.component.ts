import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { ResumenHorasHombre } from '../../models/resumenhorashombre';
import { BehaviorSubject, combineLatest, map, Observable, of, startWith, withLatestFrom } from 'rxjs';
import { ResumenhorashombreService } from '../../services/resumenhorashombre.service';

@Component({
  selector: 'app-resumen-horas-hombre',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './resumen-horas-hombre.component.html',
  styleUrl: './resumen-horas-hombre.component.css'
})
export class ResumenHorasHombreComponent {
  resumenHorasHombre!: Observable<ResumenHorasHombre[]> ;
  resumenHorasFiltradas$!: Observable<ResumenHorasHombre[]> ;

  // Observable con la lista de meses disponibles
  mesesDisponibles$!: Observable<string[]>;
   
  mesSeleccionado: string = '';
  

  // BehaviorSubject para el filtro de mes
  private mesFiltroSubject = new BehaviorSubject<string>(''); // por revisar

constructor(private resumenHorasHombreService: ResumenhorashombreService,
             private router: Router
) {}

ngOnInit() {

     this.reloadData();

     //depuracion, verificacion si se emite valor
     this.mesFiltroSubject.subscribe(value => {
      console.log('BehaviorSubject emitió:', value);
    });
   
  }
reloadData() {
    this.resumenHorasHombre = this.resumenHorasHombreService.getResumenHorasHombreMesList();

    // Obtener meses únicos y ordenados
    this.mesesDisponibles$ = this.resumenHorasHombre.pipe(
      map(resumenes => {
        const meses = [...new Set(resumenes.map(r => r.mes))];
        return meses.sort((a, b) => b.localeCompare(a)); // Orden descendente
      })
    );

   
// Combinar datos y filtro
    this.resumenHorasFiltradas$ = combineLatest([
      this.resumenHorasHombre,
      this.mesFiltroSubject.pipe(startWith(''))
    ]).pipe(
      map(([resumenes, mesFiltro]) => {
        if (!mesFiltro || mesFiltro === '') {
          return resumenes;
        }
        return resumenes.filter(item => item.mes === mesFiltro);
      })
    );

    // Para depuración
    this.resumenHorasFiltradas$.subscribe(data => {
      console.log('Datos filtrados:', data.length);
    });
  }

 filtrarPorMes(): void {
  console.log('Mes seleccionado:', this.mesSeleccionado); // Para depuración
  console.log('Meses disponibles:', this.mesesDisponibles$); // Para depuración
  this.mesFiltroSubject.next(this.mesSeleccionado);
}

   limpiarFiltro(): void {
    this.mesSeleccionado = '';
    this.filtrarPorMes();
  }

  getNombreMes(mes: string): string {
    if (!mes) return '';
    
    try {
      // Asumiendo formato YYYY-MM
      const [anio, mesNum] = mes.split('-');
      const fecha = new Date(parseInt(anio), parseInt(mesNum) - 1, 1);
      
      const nombresMeses = [
        'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
        'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
      ];
      
      return `${nombresMeses[fecha.getMonth()]} ${anio}`;
    } catch (error) {
      return mes;
    }
  }

  obtenerMesActual(): string {
    const ahora = new Date();
    const mes = (ahora.getMonth() + 1).toString().padStart(2, '0');
    const anio = ahora.getFullYear();
    return `${anio}-${mes}`;
  }
}



import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { BehaviorSubject, combineLatest, map, startWith } from 'rxjs';
import { Observable } from 'rxjs';

import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatDividerModule } from '@angular/material/divider';

import { ResumenHorasHombre } from '../../models/resumenhorashombre';
import { ResumenhorashombreService } from '../../services/resumenhorashombre.service';

@Component({
  selector: 'app-resumen-horas-hombre',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
    MatTooltipModule,
    MatFormFieldModule,
    MatSelectModule,
    MatDividerModule,
  ],
  templateUrl: './resumen-horas-hombre.component.html',
  styleUrl: './resumen-horas-hombre.component.css'
})
export class ResumenHorasHombreComponent implements OnInit {
  resumenHorasHombre!: Observable<ResumenHorasHombre[]>;
  resumenHorasFiltradas$!: Observable<ResumenHorasHombre[]>;
  mesesDisponibles$!: Observable<string[]>;

  mesSeleccionado = '';

  displayedColumns = [
    'workshop', 'num_mecanicos', 'h_available', 'h_estimated',
    'h_real', 'porcentaje_ocupacion', 'porcentaje_desviacion', 'mes'
  ];

  private mesFiltroSubject = new BehaviorSubject<string>('');

  constructor(private resumenService: ResumenhorashombreService) {}

  ngOnInit(): void { this.reloadData(); }

  reloadData(): void {
    this.resumenHorasHombre = this.resumenService.getResumenHorasHombreMesList();

    this.mesesDisponibles$ = this.resumenHorasHombre.pipe(
      map(data => [...new Set(data.map(r => r.mes))].sort((a, b) => b.localeCompare(a)))
    );

    this.resumenHorasFiltradas$ = combineLatest([
      this.resumenHorasHombre,
      this.mesFiltroSubject.pipe(startWith(''))
    ]).pipe(
      map(([data, mes]) => mes ? data.filter(r => r.mes === mes) : data)
    );
  }

  filtrarPorMes(): void { this.mesFiltroSubject.next(this.mesSeleccionado); }

  limpiarFiltro(): void {
    this.mesSeleccionado = '';
    this.mesFiltroSubject.next('');
  }

  getNombreMes(mes: string): string {
    if (!mes) return '';
    try {
      const [anio, mesNum] = mes.split('-');
      const nombres = ['Enero','Febrero','Marzo','Abril','Mayo','Junio',
                       'Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
      return `${nombres[parseInt(mesNum) - 1]} ${anio}`;
    } catch { return mes; }
  }

  getPctClass(pct: number): string {
    if (pct >= 90) return 'num-negative';
    if (pct >= 70) return 'num-neutral';
    return 'num-positive';
  }
}

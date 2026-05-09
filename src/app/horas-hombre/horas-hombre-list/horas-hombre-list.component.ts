import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';

import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';

import { CdkDragDrop, DragDropModule, moveItemInArray } from '@angular/cdk/drag-drop';

import { HorasHombre } from '../../models/horashombre';
import { HorashombreService } from '../../services/horashombre.service';

@Component({
  selector: 'app-horas-hombre-list',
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
    DragDropModule,
  ],
  templateUrl: './horas-hombre-list.component.html',
  styleUrl: './horas-hombre-list.component.css'
})
export class HorasHombreListComponent implements OnInit {
  dataSource = new MatTableDataSource<HorasHombre>([]);
  private allData: HorasHombre[] = [];

  selectedMes: number | null = null;
  selectedAnio: number | null = null;

  meses = [
    { valor: 1,  nombre: 'Enero' },
    { valor: 2,  nombre: 'Febrero' },
    { valor: 3,  nombre: 'Marzo' },
    { valor: 4,  nombre: 'Abril' },
    { valor: 5,  nombre: 'Mayo' },
    { valor: 6,  nombre: 'Junio' },
    { valor: 7,  nombre: 'Julio' },
    { valor: 8,  nombre: 'Agosto' },
    { valor: 9,  nombre: 'Septiembre' },
    { valor: 10, nombre: 'Octubre' },
    { valor: 11, nombre: 'Noviembre' },
    { valor: 12, nombre: 'Diciembre' },
  ];

  displayedColumns = [
    'drag', 'codigoTarea', 'personaMro', 'descTrabajo', 'workshop',
    'estadoTarea', 'fechaRegistro', 'fechaTrabajo',
    'horasProgramadas', 'horasReales', 'desviacionHoras', 'acciones'
  ];

  constructor(private horashombreService: HorashombreService) {}

  ngOnInit(): void { this.reloadData(); }

  get anios(): number[] {
    const years = new Set(
      this.allData.map(r => new Date(r.fechaTrabajo).getFullYear()).filter(y => !isNaN(y))
    );
    return Array.from(years).sort((a, b) => b - a);
  }

  get filtroActivo(): boolean {
    return this.selectedMes !== null || this.selectedAnio !== null;
  }

  reloadData(): void {
    this.horashombreService.getHorasHombreList().subscribe({
      next: data => {
        this.allData = data;
        this.applyFilter();
      },
      error: err => console.error(err)
    });
  }

  applyFilter(): void {
    let filtered = [...this.allData];
    if (this.selectedAnio !== null) {
      filtered = filtered.filter(r => new Date(r.fechaTrabajo).getFullYear() === this.selectedAnio);
    }
    if (this.selectedMes !== null) {
      filtered = filtered.filter(r => new Date(r.fechaTrabajo).getMonth() + 1 === this.selectedMes);
    }
    this.dataSource.data = filtered;
  }

  clearFilter(): void {
    this.selectedMes = null;
    this.selectedAnio = null;
    this.dataSource.data = [...this.allData];
  }

  deleteHorasHombre(id: number): void {
    this.horashombreService.deleteHorasHombre(id).subscribe({
      next: () => this.reloadData(),
      error: err => console.error(err)
    });
  }

  drop(event: CdkDragDrop<HorasHombre[]>): void {
    moveItemInArray(this.dataSource.data, event.previousIndex, event.currentIndex);
    this.dataSource.data = [...this.dataSource.data];
  }

  getStatusClass(estado: string): string {
    const e = (estado || '').toLowerCase();
    if (e === 'completado' || e === 'finalizado') return 'chip-active';
    if (e === 'pendiente')  return 'chip-pending';
    if (e === 'en progreso' || e === 'en proceso') return 'chip-progress';
    if (e === 'cancelado')  return 'chip-inactive';
    return 'chip-default';
  }

  getDesvClass(desv: number): string {
    if (!desv && desv !== 0) return 'num-neutral';
    if (desv > 0) return 'num-negative';
    if (desv < 0) return 'num-positive';
    return 'num-neutral';
  }
}

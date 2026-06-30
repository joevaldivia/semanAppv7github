import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { forkJoin } from 'rxjs';

import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';

import { BancoTareas } from '../../models/bancotareas';
import { BancotareasService } from '../../services/bancotareas.service';
import { SeccionGerencia } from '../../models/seccion-gerencia';
import { SeccionGerenciaService } from '../../services/seccion-gerencia.service';

@Component({
  selector: 'app-banco-tareas-list',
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
    MatProgressSpinnerModule,
    MatDividerModule,
    MatFormFieldModule,
    MatSelectModule,
  ],
  templateUrl: './banco-tareas-list.component.html',
  styleUrl: './banco-tareas-list.component.css'
})
export class BancoTareasListComponent implements OnInit {

  private allData: BancoTareas[] = [];
  dataSource:      BancoTareas[] = [];
  loading = false;

  filtroWorkshop  = '';
  workshopOptions: string[] = [];

  displayedColumns = ['codigo', 'descTarea', 'horasProgramadas', 'pctFactor', 'estado', 'acciones'];
  taskCodesColumns = ['taskCode', 'descripcion', 'workshop', 'horasProgramadas', 'estado'];

  showModal         = false;
  selectedWorkOrder = '';
  taskCodesData:    any[] = [];
  loadingTaskCodes  = false;
  modalTitle        = '';

  constructor(
    private bancotareasService: BancotareasService,
    private seccionService:     SeccionGerenciaService
  ) {}

  get filtroActivo(): boolean { return !!this.filtroWorkshop; }

  ngOnInit(): void { this.reloadData(); }

  reloadData(): void {
    this.loading = true;
    forkJoin({
      tareas:    this.bancotareasService.getBancoTareasList(),
      secciones: this.seccionService.getAll()
    }).subscribe({
      next: ({ tareas, secciones }) => {
        this.allData = tareas as BancoTareas[];

        // Workshops de la gerencia GMC — siempre visibles
        this.workshopOptions = [
          ...new Set(
            (secciones as SeccionGerencia[])
              .filter(s => s.gerencia?.codigoGerencia === 'GMC' && s.activo !== false)
              .map(s => s.workshop)
              .filter((w): w is string => !!w?.trim())
          )
        ].sort();

        this.applyFilter();
        this.loading = false;
      },
      error: err => { console.error(err); this.loading = false; }
    });
  }

  applyFilter(): void {
    this.dataSource = this.filtroWorkshop
      ? this.allData.filter(t => t.workshop === this.filtroWorkshop)
      : [...this.allData];
  }

  clearFilter(): void {
    this.filtroWorkshop = '';
    this.applyFilter();
  }

  deleteBancoTareas(id: number): void {
    this.bancotareasService.deleteBancoTareas(id).subscribe({
      next: () => this.reloadData(),
      error: err => console.error(err)
    });
  }

  verTaskCodes(workOrder: string, descripcion: string): void {
    this.selectedWorkOrder = workOrder;
    this.modalTitle        = `${workOrder} — ${descripcion}`;
    this.loadingTaskCodes  = true;
    this.showModal         = true;

    this.bancotareasService.getTaskInfoByCodigo(workOrder).subscribe({
      next: (data) => {
        this.taskCodesData = data.success && data.taskInfo
          ? data.taskInfo.map((t: any) => ({
              taskCode:         t.taskCode,
              descripcion:      t.descripcion,
              workshop:         '-',
              horasProgramadas: '-',
              estado:           'Activo'
            }))
          : [];
        this.loadingTaskCodes = false;
      },
      error: () => {
        this.taskCodesData    = [];
        this.loadingTaskCodes = false;
      }
    });
  }

  cerrarModal(): void {
    this.showModal         = false;
    this.taskCodesData     = [];
    this.selectedWorkOrder = '';
  }

  getStatusClass(estado: string): string {
    const e = (estado || '').toLowerCase();
    if (e === 'activo')      return 'chip-active';
    if (e === 'inactivo')    return 'chip-inactive';
    if (e === 'pendiente')   return 'chip-pending';
    if (e === 'en progreso') return 'chip-progress';
    return 'chip-default';
  }
}

import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Observable } from 'rxjs';

import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDividerModule } from '@angular/material/divider';

import { BancoTareas } from '../../models/bancotareas';
import { BancotareasService } from '../../services/bancotareas.service';

@Component({
  selector: 'app-banco-tareas-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
    MatTooltipModule,
    MatProgressSpinnerModule,
    MatDividerModule,
  ],
  templateUrl: './banco-tareas-list.component.html',
  styleUrl: './banco-tareas-list.component.css'
})
export class BancoTareasListComponent implements OnInit {
  bancotareas!: Observable<BancoTareas[]>;

  displayedColumns = ['codigo', 'descTarea', 'horasProgramadas', 'pctFactor', 'estado', 'acciones'];

  taskCodesColumns = ['taskCode', 'descripcion', 'workshop', 'horasProgramadas', 'estado'];

  showModal = false;
  selectedWorkOrder = '';
  taskCodesData: any[] = [];
  loadingTaskCodes = false;
  modalTitle = '';

  constructor(private bancotareasService: BancotareasService) {}

  ngOnInit(): void { this.reloadData(); }

  reloadData(): void {
    this.bancotareas = this.bancotareasService.getBancoTareasList();
  }

  deleteBancoTareas(id: number): void {
    this.bancotareasService.deleteBancoTareas(id).subscribe({
      next: () => this.reloadData(),
      error: err => console.error(err)
    });
  }

  verTaskCodes(workOrder: string, descripcion: string): void {
    this.selectedWorkOrder = workOrder;
    this.modalTitle = `${workOrder} — ${descripcion}`;
    this.loadingTaskCodes = true;
    this.showModal = true;

    this.bancotareasService.getTaskInfoByCodigo(workOrder).subscribe({
      next: (data) => {
        this.taskCodesData = data.success && data.taskInfo
          ? data.taskInfo.map((t: any) => ({
              taskCode: t.taskCode,
              descripcion: t.descripcion,
              workshop: '-',
              horasProgramadas: '-',
              estado: 'Activo'
            }))
          : [];
        this.loadingTaskCodes = false;
      },
      error: () => {
        this.taskCodesData = [];
        this.loadingTaskCodes = false;
      }
    });
  }

  cerrarModal(): void {
    this.showModal = false;
    this.taskCodesData = [];
    this.selectedWorkOrder = '';
  }

  getStatusClass(estado: string): string {
    const e = (estado || '').toLowerCase();
    if (e === 'activo')   return 'chip-active';
    if (e === 'inactivo') return 'chip-inactive';
    if (e === 'pendiente') return 'chip-pending';
    if (e === 'en progreso') return 'chip-progress';
    return 'chip-default';
  }
}

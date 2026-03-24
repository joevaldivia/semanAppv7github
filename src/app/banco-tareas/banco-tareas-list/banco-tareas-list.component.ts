import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Observable } from 'rxjs';
import { BancoTareas } from '../../models/bancotareas';
import { BancotareasService } from '../../services/bancotareas.service';

@Component({
  selector: 'app-banco-tareas-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule
  ],
  templateUrl: './banco-tareas-list.component.html',
  styleUrl: './banco-tareas-list.component.css'
})
export class BancoTareasListComponent {

bancotareas!: Observable<BancoTareas[]>;

// Variables para el modal de task codes
  showModal: boolean = false;
  selectedWorkOrder: string = '';
  taskCodesData: any[] = [];
  loadingTaskCodes: boolean = false;
  modalTitle: string = '';

constructor(private bancotareasService: BancotareasService) {}
ngOnInit() {
    this.reloadData();
  }
 reloadData() {
    this.bancotareas = this.bancotareasService.getBancoTareasList();
  }
   deleteBancoTareas(id: number) {
    this.bancotareasService.deleteBancoTareas(id)
      .subscribe(
        data => {
          console.log(data);
          this.reloadData();
        },
        error => console.log(error));
  }

  // Método para abrir el modal y cargar los task codes
  verTaskCodes(workOrder: string, descripcion: string): void {
    this.selectedWorkOrder = workOrder;
    this.modalTitle = `Task Codes para: ${workOrder} - ${descripcion}`;
    this.loadingTaskCodes = true;
    this.showModal = true;
    
    // Llamar al servicio para obtener los task codes
    this.bancotareasService.getTaskInfoByCodigo(workOrder).subscribe({
      next: (data) => {
        if (data.success && data.taskInfo) {
          this.taskCodesData = data.taskInfo.map((task: any) => ({
            taskCode: task.taskCode,
            descripcion: task.descripcion,
            // Como el servicio actual no devuelve estos campos, los dejamos vacíos
            // o podrías obtenerlos de otra fuente
            workshop: '-',
            horasProgramadas: '-',
            estado: 'Activo'
          }));
        } else {
          this.taskCodesData = [];
        }
        this.loadingTaskCodes = false;
      },
      error: (error) => {
        console.error('Error al obtener task codes:', error);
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
}

import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { HorasHombre } from '../../models/horashombre';
import { HorashombreService } from '../../services/horashombre.service';

import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

@Component({
  selector: 'app-edit-horas-hombre',
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterModule,
    MatCardModule, MatFormFieldModule, MatInputModule,
    MatButtonModule, MatIconModule, MatSelectModule,
    MatDividerModule, MatProgressSpinnerModule,
  ],
  templateUrl: './edit-horas-hombre.component.html',
  styleUrl: './edit-horas-hombre.component.css'
})
export class EditHorasHombreComponent {
  id!: number;
  horashombres: HorasHombre = new HorasHombre();
  submitted    = false;
  loading      = false;
  errorMessage = '';
  modoHoras: 'libre' | 'calculado' | 'manual' = 'libre';
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private horashombreService: HorashombreService
  ) { }

  ngOnInit(): void {
    this.id = this.route.snapshot.params['id'];
    this.loadHorasHombre(this.id);
  }

  loadHorasHombre(id: number): void {
  this.loading = true;
  this.horashombreService.getHorasHombreById(id).subscribe({
    next: (data) => {
      this.horashombres = data;
      this.determinarModoInicial();
      this.loading = false;
    },
    error: (error) => {
      console.error('Error al cargar:', error);
      this.loading = false;
    }
  });
}
  onSubmit(): void {
    if (this.modoHoras === 'manual') {
      this.horashombres.horaInicio = null;
      this.horashombres.horaFin    = null;
    } else {
      this.horashombres.horaInicio = this.normalizarHora(this.horashombres.horaInicio);
      this.horashombres.horaFin    = this.normalizarHora(this.horashombres.horaFin);
    }
    // Desviación: H.Programadas - H.Reales → positivo = ahorro, negativo = exceso
    this.horashombres.desviacionHoras =
      (Number(this.horashombres.horasProgramadas) || 0) -
      (Number(this.horashombres.horasReales) || 0);

    this.loading      = true;
    this.errorMessage = '';
    this.horashombreService.updateHorasHombre(this.id, this.horashombres).subscribe({
      next: () => {
        this.loading = false;
        this.router.navigate(['/horashombre']);
      },
      error: (error) => {
        this.loading      = false;
        this.errorMessage = `Error al actualizar: ${error?.status} ${error?.statusText ?? ''} — ${error?.error?.message ?? error?.message ?? 'Sin detalle'}`;
        console.error('Error actualizando horas hombre:', error);
      }
    });
  }

  onHorasRealesChange(): void {
    const val = Number(this.horashombres.horasReales);
    if (val > 0) {
      if (this.modoHoras !== 'manual') {
        this.modoHoras = 'manual';
        this.horashombres.horaInicio = '08:00';
        this.horashombres.horaFin    = '18:00';
      }
    } else {
      if (this.modoHoras === 'manual') {
        this.modoHoras = 'libre';
        this.horashombres.horaInicio = null;
        this.horashombres.horaFin    = null;
      }
    }
    this.recalcularDesviacion();
  }

  onHorasProgramadasChange(): void { this.recalcularDesviacion(); }

  onHoraInicioChange(): void { this.recalcularDesdeHorario(); }
  onHoraFinChange():    void { this.recalcularDesdeHorario(); }

  get mensajeModoHoras(): string {
    if (this.modoHoras === 'calculado') return 'Horas calculadas automáticamente desde el horario registrado';
    if (this.modoHoras === 'manual')    return 'Modo manual activo · el horario muestra valores de referencia';
    return 'Registra hora inicio y fin para calcular automáticamente, o escribe las horas directamente';
  }

  private recalcularDesdeHorario(): void {
    const i = this.horashombres.horaInicio;
    const f = this.horashombres.horaFin;
    if (i && f) {
      const [hI, mI] = i.split(':').map(Number);
      const [hF, mF] = f.split(':').map(Number);
      const diff = (hF * 60 + mF) - (hI * 60 + mI);
      if (diff > 0) {
        this.horashombres.horasReales = parseFloat((diff / 60).toFixed(2));
        this.modoHoras = 'calculado';
      }
    } else if (!i && !f && this.modoHoras === 'calculado') {
      this.horashombres.horasReales = 0;
      this.modoHoras = 'libre';
    }
    this.recalcularDesviacion();
  }

  recalcularDesviacion(): void {
    this.horashombres.desviacionHoras =
      (Number(this.horashombres.horasProgramadas) || 0) -
      (Number(this.horashombres.horasReales) || 0);
  }

  get desvClass(): string {
    const d = this.horashombres.desviacionHoras ?? 0;
    if (d > 0) return 'desv-positivo';
    if (d < 0) return 'desv-negativo';
    return 'desv-neutro';
  }

  private normalizarHora(hora: string | null): string | null {
    if (!hora) return null;
    return hora.length === 5 ? hora + ':00' : hora;
  }

  private determinarModoInicial(): void {
    if (this.horashombres.horaInicio && this.horashombres.horaFin) {
      this.modoHoras = 'calculado';
    } else if (Number(this.horashombres.horasReales) > 0) {
      this.modoHoras = 'manual';
      if (!this.horashombres.horaInicio) this.horashombres.horaInicio = '08:00';
      if (!this.horashombres.horaFin)    this.horashombres.horaFin    = '18:00';
    } else {
      this.modoHoras = 'libre';
    }
  }
}



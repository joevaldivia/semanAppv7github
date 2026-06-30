import { Component, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { MatStepper, MatStepperModule } from '@angular/material/stepper';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDividerModule } from '@angular/material/divider';
import { MatChipsModule } from '@angular/material/chips';
import { MatExpansionModule } from '@angular/material/expansion';
import {
  MigrationService, FilaPreview, PreviewResponse,
  MigracionResult, LogEntry, PersonaRef
} from '../services/migration.service';

@Component({
  selector: 'app-migracion',
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterModule,
    MatStepperModule, MatCardModule, MatButtonModule, MatIconModule,
    MatTableModule, MatProgressSpinnerModule, MatTooltipModule,
    MatDividerModule, MatChipsModule, MatExpansionModule,
  ],
  templateUrl: './migracion.component.html',
  styleUrl: './migracion.component.css'
})
export class MigracionComponent {

  @ViewChild('stepper') stepper!: MatStepper;

  // ── Estado general ───────────────────────────────────────────────
  archivoSeleccionado: File | null = null;
  nombreArchivo = '';
  cargando = false;
  errorGlobal = '';

  // ── Step 1 ───────────────────────────────────────────────────────
  personas: PersonaRef[] = [];
  columnasPersonas = ['id', 'apellido', 'nombre', 'cargo', 'gerencia', 'workshop'];
  filtroBusqueda = '';

  // ── Step 2 ───────────────────────────────────────────────────────
  preview: PreviewResponse | null = null;
  columnasPreview = ['numFila', 'personaMro', 'fecha', 'tareaAsignada',
                     'horasReales', 'horaInicio', 'horaFin', 'estado', 'errores'];

  // ── Step 3 ───────────────────────────────────────────────────────
  resultado: MigracionResult | null = null;

  // ── Step 4 ───────────────────────────────────────────────────────
  log: LogEntry[] = [];
  columnasLog = ['idLog', 'fechaLog', 'itId', 'resultado', 'mensaje'];
  filtroLog = '';

  constructor(private migSvc: MigrationService) {
    this.migSvc.obtenerPersonas().subscribe({
      next: p => this.personas = p,
      error: () => {}
    });
  }

  // ── Selección de archivo ─────────────────────────────────────────
  onFileChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files?.length) {
      this.archivoSeleccionado = input.files[0];
      this.nombreArchivo = input.files[0].name;
      this.preview = null;
      this.errorGlobal = '';
    }
  }

  // ── Analizar CSV (Step 1 → 2) ────────────────────────────────────
  analizarArchivo(): void {
    if (!this.archivoSeleccionado) return;
    this.cargando = true;
    this.errorGlobal = '';
    this.migSvc.previewCSV(this.archivoSeleccionado).subscribe({
      next: (resp) => {
        this.preview = resp;
        this.cargando = false;
        setTimeout(() => this.stepper.next(), 100);
      },
      error: (err) => {
        this.errorGlobal = err.error?.error || 'Error al analizar el archivo';
        this.cargando = false;
      }
    });
  }

  // ── Ejecutar migración (Step 3 → 4) ─────────────────────────────
  ejecutarMigracion(): void {
    if (!this.archivoSeleccionado) return;
    this.cargando = true;
    this.errorGlobal = '';
    this.migSvc.ejecutar(this.archivoSeleccionado).subscribe({
      next: (res) => {
        this.resultado = res;
        this.cargando = false;
        this.cargarLog();
        setTimeout(() => this.stepper.next(), 100);
      },
      error: (err) => {
        this.errorGlobal = err.error?.error || 'Error durante la migración';
        this.cargando = false;
      }
    });
  }

  cargarLog(): void {
    this.migSvc.obtenerLog().subscribe({ next: l => this.log = l, error: () => {} });
  }

  descargarPlantilla(): void { this.migSvc.descargarPlantilla(); }

  reiniciar(): void {
    this.archivoSeleccionado = null;
    this.nombreArchivo = '';
    this.preview = null;
    this.resultado = null;
    this.errorGlobal = '';
    this.log = [];
    this.stepper.reset();
  }

  // ── Helpers de vista ─────────────────────────────────────────────
  get personasFiltradas(): PersonaRef[] {
    if (!this.filtroBusqueda.trim()) return this.personas;
    const q = this.filtroBusqueda.toLowerCase();
    return this.personas.filter(p =>
      (p.nombre + p.apellido + p.cargo + p.gerencia).toLowerCase().includes(q) ||
      String(p.id).includes(q)
    );
  }

  get logFiltrado(): LogEntry[] {
    if (!this.filtroLog.trim()) return this.log;
    const q = this.filtroLog.toLowerCase();
    return this.log.filter(e =>
      e.resultado.toLowerCase().includes(q) || e.mensaje.toLowerCase().includes(q)
    );
  }

  get puedeAnalizar(): boolean {
    return !!this.archivoSeleccionado && !this.cargando;
  }

  get puedeEjecutar(): boolean {
    return !!this.preview && (this.preview.filasValidas > 0) && !this.cargando;
  }

  claseFila(fila: FilaPreview): string {
    return fila.valida ? 'fila-valida' : 'fila-error';
  }

  claseResultado(r: string): string {
    if (r === 'INSERTADO') return 'chip-ok';
    if (r === 'OMITIDO')   return 'chip-warn';
    if (r === 'RESUMEN')   return 'chip-info';
    return '';
  }
}
